import type {
  MoveLocationInput,
  RealtimeNearbyEvent,
  TypedWhereFilter,
  UpdateEntryInput,
  WatchNearbyParamsInput,
  WsClientMessage,
  WsServerEvent,
} from './schemas.js';

export interface WatchNearbyHandle {
  subscriptionId: string;
  updateQuery: (patch: Partial<Omit<WatchNearbyParamsInput, 'assetType'>>) => void;
  close: () => void;
}

export interface RealtimeConnectionOptions {
  wsUrl: string;
  apiKey?: string;
  publishableKey?: string;
  token?: string;
  /** Optional home region hint (e.g. 'aws-eu-central-1', 'aws-us-east-1') for zero-hop edge routing */
  region?: string;
  devAccount?: string;
  WebSocketImpl?: typeof WebSocket;
}

/**
 * Persistent RFC 6455 WebSocket session supporting bidirectional live streaming:
 * - Subscribe to live nearby views (by coordinates, by locationId, or inside a geofence areaId)
 * - Stream high-frequency .move() GPS updates and .update() property updates
 */
export class RadiousRealtimeSession {
  private ws: WebSocket | null = null;
  private closedByUser = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingQueue: string[] = [];
  private listeners = new Map<string, { params: WatchNearbyParamsInput; onEvent: (e: RealtimeNearbyEvent) => void }>();
  private subCounter = 0;

  constructor(private readonly options: RealtimeConnectionOptions) {}

  private buildUrl(): string {
    const url = new URL(this.options.wsUrl);
    if (this.options.token) url.searchParams.set('token', this.options.token);
    else if (this.options.apiKey) url.searchParams.set('apiKey', this.options.apiKey);
    else if (this.options.publishableKey) url.searchParams.set('apiKey', this.options.publishableKey);
    else if (this.options.devAccount) url.searchParams.set('devAccount', this.options.devAccount);
    if (this.options.region) url.searchParams.set('region', this.options.region);
    return url.toString();
  }

  connect(): Promise<this> {
    this.closedByUser = false;
    return new Promise((resolve, reject) => {
      const WsCtor = this.options.WebSocketImpl ?? globalThis.WebSocket;
      if (!WsCtor) {
        reject(new Error('WebSocket implementation is unavailable in this runtime. Pass WebSocketImpl in options.'));
        return;
      }

      const ws = new WsCtor(this.buildUrl());
      this.ws = ws;
      let settled = false;

      ws.addEventListener('open', () => {
        this.reconnectAttempts = 0;
        for (const msg of this.pendingQueue) {
          ws.send(msg);
        }
        this.pendingQueue = [];
        for (const [subId, entry] of this.listeners.entries()) {
          this.sendRaw({ type: 'subscribe', subscriptionId: subId, params: entry.params });
        }
      });

      ws.addEventListener('message', (event) => {
        const text = typeof event.data === 'string' ? event.data : String(event.data);
        const parsed = JSON.parse(text) as WsServerEvent;

        if (parsed.type === 'ready' && !settled) {
          settled = true;
          resolve(this);
          return;
        }
        if (parsed.type === 'error' && !settled) {
          settled = true;
          reject(new Error(`${parsed.code}: ${parsed.message}`));
          return;
        }

        if (
          parsed.type === 'snapshot' ||
          parsed.type === 'entered' ||
          parsed.type === 'moved' ||
          parsed.type === 'updated' ||
          parsed.type === 'exited'
        ) {
          const target = this.listeners.get(parsed.subscriptionId);
          target?.onEvent(parsed as RealtimeNearbyEvent);
        }
      });

      ws.addEventListener('close', () => {
        if (!settled) {
          settled = true;
          reject(new Error('Radious realtime WebSocket closed before ready'));
        }
        if (!this.closedByUser) {
          this.scheduleReconnect();
        }
      });
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    const delay = Math.min(10_000, 350 * 2 ** this.reconnectAttempts);
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.closedByUser) {
        void this.connect().catch(() => {
          this.scheduleReconnect();
        });
      }
    }, delay);
  }

  private sendRaw(message: WsClientMessage | Record<string, unknown>): void {
    const serialized = JSON.stringify(message);
    if (this.ws && this.ws.readyState === this.ws.OPEN) {
      this.ws.send(serialized);
    } else {
      this.pendingQueue.push(serialized);
    }
  }

  /**
   * Stream a high-frequency geolocation/telemetry update over the open WebSocket.
   */
  move(assetType: string, id: string, payload: MoveLocationInput, requestId?: string): void {
    this.sendRaw({
      type: 'move',
      requestId,
      assetType,
      id,
      payload,
    });
  }

  /**
   * Stream a live metadata, global property (status, availability, price), or custom field update over WebSocket.
   */
  update(assetType: string, id: string, patch: UpdateEntryInput, requestId?: string): void {
    this.sendRaw({
      type: 'update',
      requestId,
      assetType,
      id,
      patch,
    });
  }

  watchNearby<TData extends Record<string, unknown> = Record<string, unknown>>(
    params: Omit<WatchNearbyParamsInput, 'where'> & { where?: TypedWhereFilter<TData> },
    onEvent: (event: RealtimeNearbyEvent<TData>) => void,
  ): WatchNearbyHandle {
    this.subCounter += 1;
    const subscriptionId = `sub_${this.subCounter}`;
    const normalizedParams = params as WatchNearbyParamsInput;
    this.listeners.set(subscriptionId, {
      params: normalizedParams,
      onEvent: onEvent as (e: RealtimeNearbyEvent) => void,
    });

    this.sendRaw({
      type: 'subscribe',
      subscriptionId,
      params: normalizedParams,
    });

    return {
      subscriptionId,
      updateQuery: (patch) => {
        const current = this.listeners.get(subscriptionId);
        if (current) {
          current.params = { ...current.params, ...patch };
        }
        this.sendRaw({
          type: 'update_query',
          subscriptionId,
          params: patch,
        });
      },
      close: () => {
        this.listeners.delete(subscriptionId);
        this.sendRaw({ type: 'unsubscribe', subscriptionId });
      },
    };
  }

  /**
   * Shorthand to watch all locations entering, moving, updating, or exiting inside a saved geofence area.
   */
  watchArea<TData extends Record<string, unknown> = Record<string, unknown>>(
    assetType: string,
    areaId: string,
    params: Omit<WatchNearbyParamsInput, 'assetType' | 'areaId' | 'zoneId' | 'longitude' | 'latitude' | 'locationId' | 'where'> & {
      where?: TypedWhereFilter<TData>;
    },
    onEvent: (event: RealtimeNearbyEvent<TData>) => void,
  ): WatchNearbyHandle {
    return this.watchNearby<TData>(
      {
        ...params,
        assetType,
        areaId,
      },
      onEvent,
    );
  }

  close(): void {
    this.closedByUser = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.listeners.clear();
    this.pendingQueue = [];
    this.ws?.close();
    this.ws = null;
  }
}
