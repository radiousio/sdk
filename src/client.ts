import type { z } from 'zod';
import {
  zodObjectToFields,
  type ApiErrorPayload,
  type AreaLocationsQueryInput,
  type AreaResponse,
  type AreaStatus,
  type AssetEntry,
  type AssetStatus,
  type AssetType,
  type AvatarVariants,
  type BatchMoveItem,
  type Bbox,
  type BoundarySearchCandidate,
  type ClientTokenResponse,
  type CreateAssetTypeInput,
  type CreateSharedPropertyInput,
  type CreateWebhookInput,
  type CreateZoneInput,
  type CreatedWebhookResponse,
  type GeoJsonAreaGeometry,
  type GeoJsonFeatureCollection,
  type GeoJsonPolygon,
  type GlobalPropertiesInput,
  type GlobalPropertyCatalogItem,
  type ImageVariants,
  type ListEntriesQuery,
  type MatchPointZonesInput,
  type MatchPointZonesResponse,
  type MediaKind,
  type MediaLibraryItem,
  type MediaSizeOption,
  type MediaVideoItem,
  type MintClientTokenInput,
  type MoveLocationInput,
  type NearbyOrigin,
  type NearbyResponse,
  type OutsideAreaPolicy,
  type PublicTenantAccount,
  type RealtimeNearbyEvent,
  type ResponseView,
  type SharedProperty,
  type SupportedRegionId,
  type TestWebhookInput,
  type TypedSortOption,
  type TypedWhereFilter,
  type UpdateAssetTypeInput,
  type UpdateEntryInput,
  type UpdateSharedPropertyInput,
  type UpdateWebhookInput,
  type UpdateZoneInput,
  type UpsertEntryInput,
  type WatchNearbyParamsInput,
  type WebhookDelivery,
  type WebhookEndpoint,
  type ZodToFieldsOptions,
  type Zone,
} from './schemas.js';
import { RadiousApiError } from './errors.js';
import { RadiousRealtimeSession, type WatchNearbyHandle } from './realtime.js';
import { verifyWebhookSignature } from './webhooks.js';

export interface RadiousClientOptions {
  /** Secret workspace API key (rad_sk_live_... / rad_live_...) for backend / agent usage */
  apiKey?: string;
  /** Read-only Publishable API key (rad_pk_live_...) safe for Next.js / browser direct reads */
  publishableKey?: string;
  /** Short-lived scoped client token (rad_tok_...) for browser / mobile direct calls */
  token?: string;
  /** Optional preferred data residency region (e.g. 'aws-eu-central-1', 'aws-us-east-1') sent via X-Radious-Region for zero-hop edge routing */
  region?: SupportedRegionId | (string & {});
  /** Local dev-mode account bypass ID (only works when server has RADIOUS_DEV_MODE=true) */
  devAccount?: string;
  /** Base REST API URL (defaults to https://api.radious.io, or http://localhost:4000 when using devAccount without an API key) */
  baseUrl?: string;
  /** Optional custom WebSocket URL (derived from baseUrl if omitted) */
  wsUrl?: string;
  /** Optional custom fetch implementation */
  fetchImpl?: typeof fetch;
  /** Optional custom WebSocket implementation */
  WebSocketImpl?: typeof WebSocket;
}

export interface DefineAssetFromZodInput<TSchema extends z.ZodObject<z.ZodRawShape>> extends ZodToFieldsOptions {
  slug: string;
  name: string;
  description?: string;
  defaultTtlSeconds?: number | null;
  globalProperties?: GlobalPropertiesInput;
  tableColumns?: string[] | null;
  allowedAreaIds?: string[] | null;
  outsideAreaPolicy?: OutsideAreaPolicy;
  schema: TSchema;
}

export interface MediaUrlOptions {
  size?: 'small' | 'medium' | 'large' | 'original' | 'poster';
  width?: number;
  height?: number;
  fit?: 'cover' | 'contain' | 'inside' | 'fill';
  format?: 'webp' | 'avif' | 'jpeg' | 'png';
  quality?: number;
}

export interface PublicRegionInfo {
  id: SupportedRegionId;
  slug: string;
  label: string;
  shortLabel: string;
  locationCity: string;
  active: boolean;
}

export interface MediaUploadResponse {
  mediaId: string;
  kind: MediaKind;
  storage: 'r2' | 'local';
  region?: SupportedRegionId;
  deliveryUrl: string;
  avatar?: AvatarVariants;
  image?: ImageVariants;
  images?: ImageVariants;
  video?: MediaVideoItem;
  metadata: Record<string, unknown>;
}

export type TypedUpsertEntryInput<TData extends Record<string, unknown>> = Omit<UpsertEntryInput, 'data'> & {
  data: TData;
};

export type TypedUpdateEntryInput<TData extends Record<string, unknown>> = Omit<UpdateEntryInput, 'data'> & {
  data?: Partial<TData>;
};

type NearbyCommonQuery<TData extends Record<string, unknown>> = {
  radiusMeters?: number;
  areaIds?: string[];
  excludeSelf?: boolean;
  q?: string;
  status?: AssetStatus | AssetStatus[];
  areaStatus?: AreaStatus | AreaStatus[];
  where?: TypedWhereFilter<TData>;
  includeExpired?: boolean;
  includeOutsideAreas?: boolean;
  view?: ResponseView;
  mediaSize?: MediaSizeOption;
  sort?: TypedSortOption<TData>;
  limit?: number;
  offset?: number;
};

export type TypedNearbyQueryInput<TData extends Record<string, unknown>> =
  | (NearbyCommonQuery<TData> & {
      near: NearbyOrigin;
      longitude?: never;
      latitude?: never;
      locationId?: never;
      locationAssetType?: never;
    })
  | (NearbyCommonQuery<TData> & {
      longitude: number;
      latitude: number;
      near?: never;
      locationId?: never;
      locationAssetType?: never;
    })
  | (NearbyCommonQuery<TData> & {
      locationId: string;
      locationAssetType?: string;
      longitude?: never;
      latitude?: never;
      near?: never;
    });

export type TypedAreaCommonQuery<TData extends Record<string, unknown>> = {
  q?: string;
  status?: AssetStatus | AssetStatus[];
  areaStatus?: AreaStatus | AreaStatus[];
  where?: TypedWhereFilter<TData>;
  includeExpired?: boolean;
  includeOutsideAreas?: boolean;
  view?: ResponseView;
  mediaSize?: MediaSizeOption;
  sort?: TypedSortOption<TData>;
  limit?: number;
  offset?: number;
};

export type TypedAreaQueryInput<TData extends Record<string, unknown>> =
  | (TypedAreaCommonQuery<TData> & { zoneId: string; areaId?: never; polygon?: never; geometry?: never; bbox?: never })
  | (TypedAreaCommonQuery<TData> & { areaId: string; zoneId?: never; polygon?: never; geometry?: never; bbox?: never })
  | (TypedAreaCommonQuery<TData> & { polygon: GeoJsonPolygon; geometry?: never; zoneId?: never; areaId?: never; bbox?: never })
  | (TypedAreaCommonQuery<TData> & { geometry: GeoJsonAreaGeometry; polygon?: never; zoneId?: never; areaId?: never; bbox?: never })
  | (TypedAreaCommonQuery<TData> & { bbox: Bbox; zoneId?: never; areaId?: never; polygon?: never; geometry?: never });

export class RadiousCollection<TData extends Record<string, unknown> = Record<string, unknown>> {
  constructor(
    private readonly client: RadiousClient,
    public readonly assetType: string,
  ) {}

  upsert(entry: TypedUpsertEntryInput<TData>): Promise<{ entry: AssetEntry<TData>; created: boolean }> {
    return this.client.request('POST', `/v1/assets/${encodeURIComponent(this.assetType)}/entries`, entry);
  }

  bulkUpsert(
    input: TypedUpsertEntryInput<TData>[] | GeoJsonFeatureCollection,
  ): Promise<{ created: number; updated: number; entries: AssetEntry<TData>[] }> {
    const body = Array.isArray(input) ? { entries: input } : input;
    return this.client.request('POST', `/v1/assets/${encodeURIComponent(this.assetType)}/entries/bulk`, body);
  }

  exportGeoJson(): Promise<GeoJsonFeatureCollection> {
    return this.client.request('GET', `/v1/assets/${encodeURIComponent(this.assetType)}/entries/export?format=geojson`);
  }

  exportJson(): Promise<{ assetType: string; count: number; entries: AssetEntry<TData>[] }> {
    return this.client.request('GET', `/v1/assets/${encodeURIComponent(this.assetType)}/entries/export?format=json`);
  }

  list(query?: Partial<ListEntriesQuery>): Promise<{ items: AssetEntry<TData>[]; total: number }> {
    const params = new URLSearchParams();
    if (query?.q) params.set('q', query.q);
    if (query?.status) params.set('status', query.status);
    if (query?.areaStatus) params.set('areaStatus', query.areaStatus);
    if (query?.includeExpired) params.set('includeExpired', 'true');
    if (query?.view) params.set('view', query.view);
    if (query?.mediaSize) params.set('mediaSize', query.mediaSize);
    if (query?.sort !== undefined) {
      const sortItems = Array.isArray(query.sort) ? query.sort : [query.sort];
      const encoded = sortItems
        .map((item) => (typeof item === 'string' ? item : `${item.field}:${item.direction ?? 'asc'}`))
        .join(',');
      if (encoded) params.set('sort', encoded);
    }
    if (query?.limit !== undefined) params.set('limit', String(query.limit));
    if (query?.offset !== undefined) params.set('offset', String(query.offset));
    const qs = params.toString();
    return this.client.request('GET', `/v1/assets/${encodeURIComponent(this.assetType)}/entries${qs ? `?${qs}` : ''}`);
  }

  get(
    idOrExternalId: string,
    opts?: { view?: ResponseView; mediaSize?: MediaSizeOption },
  ): Promise<{ entry: AssetEntry<TData> }> {
    const params = new URLSearchParams();
    if (opts?.view) params.set('view', opts.view);
    if (opts?.mediaSize) params.set('mediaSize', opts.mediaSize);
    const qs = params.toString();
    return this.client.request(
      'GET',
      `/v1/assets/${encodeURIComponent(this.assetType)}/entries/${encodeURIComponent(idOrExternalId)}${qs ? `?${qs}` : ''}`,
    );
  }

  update(id: string, patch: TypedUpdateEntryInput<TData>): Promise<{ entry: AssetEntry<TData> }> {
    return this.client.request(
      'PATCH',
      `/v1/assets/${encodeURIComponent(this.assetType)}/entries/${encodeURIComponent(id)}`,
      patch,
    );
  }

  move(id: string, coords: MoveLocationInput): Promise<{ entry: AssetEntry<TData> }> {
    return this.client.request(
      'PATCH',
      `/v1/assets/${encodeURIComponent(this.assetType)}/entries/${encodeURIComponent(id)}/location`,
      coords,
    );
  }

  moveBatch(moves: BatchMoveItem[]): Promise<{ updatedCount: number; entries: AssetEntry<TData>[] }> {
    return this.client.request('POST', `/v1/assets/${encodeURIComponent(this.assetType)}/locations/batch-move`, {
      moves,
    });
  }

  delete(id: string): Promise<void> {
    return this.client.request(
      'DELETE',
      `/v1/assets/${encodeURIComponent(this.assetType)}/entries/${encodeURIComponent(id)}`,
    );
  }

  nearby(query: TypedNearbyQueryInput<TData>): Promise<NearbyResponse<TData>> {
    return this.client.request('POST', `/v1/assets/${encodeURIComponent(this.assetType)}/nearby`, query);
  }

  findNearby(query: TypedNearbyQueryInput<TData>): Promise<NearbyResponse<TData>> {
    return this.nearby(query);
  }

  findInArea(query: TypedAreaQueryInput<TData>): Promise<AreaResponse<TData>> {
    return this.client.request('POST', `/v1/assets/${encodeURIComponent(this.assetType)}/in-area`, query);
  }

  findInZone(
    zoneIdOrSlug: string,
    query?: TypedAreaCommonQuery<TData>,
  ): Promise<AreaResponse<TData>> {
    return this.findInArea({ ...query, zoneId: zoneIdOrSlug });
  }

  async watchNearby(
    params: Omit<WatchNearbyParamsInput, 'assetType' | 'where'> & { where?: TypedWhereFilter<TData> },
    onEvent: (event: RealtimeNearbyEvent<TData>) => void,
  ): Promise<WatchNearbyHandle> {
    const session = await this.client.getOrConnectRealtime();
    return session.watchNearby<TData>({ ...params, assetType: this.assetType }, onEvent);
  }

  async watchArea(
    areaId: string,
    params: Omit<WatchNearbyParamsInput, 'assetType' | 'areaId' | 'zoneId' | 'longitude' | 'latitude' | 'locationId' | 'where'> & {
      where?: TypedWhereFilter<TData>;
    },
    onEvent: (event: RealtimeNearbyEvent<TData>) => void,
  ): Promise<WatchNearbyHandle> {
    const session = await this.client.getOrConnectRealtime();
    return session.watchArea<TData>(this.assetType, areaId, params, onEvent);
  }
}

export class RadiousClient {
  private readonly baseUrl: string;
  private readonly wsUrl: string;
  private readonly fetchImpl: typeof fetch;
  private sharedRealtime: RadiousRealtimeSession | null = null;

  constructor(private readonly options: RadiousClientOptions = {}) {
    const defaultBaseUrl =
      options.devAccount && !options.apiKey && !options.publishableKey && !options.token
        ? 'http://localhost:4000'
        : 'https://api.radious.io';
    this.baseUrl = (options.baseUrl ?? defaultBaseUrl).replace(/\/+$/, '');
    this.wsUrl =
      options.wsUrl ??
      `${this.baseUrl.replace(/^http/, 'ws')}/v1/realtime`;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  collection<TData extends Record<string, unknown> = Record<string, unknown>>(
    assetType: string,
  ): RadiousCollection<TData> {
    return new RadiousCollection<TData>(this, assetType);
  }

  readonly assets = {
    listTypes: () => this.request<{ assetTypes: AssetType[] }>('GET', '/v1/asset-types'),
    getType: (slug: string) =>
      this.request<{ assetType: AssetType; typescriptInterface: string; zodSchemaCode: string }>(
        'GET',
        `/v1/asset-types/${encodeURIComponent(slug)}`,
      ),
    defineType: (input: CreateAssetTypeInput) =>
      this.request<{ assetType: AssetType; typescriptInterface: string; zodSchemaCode: string }>(
        'POST',
        '/v1/asset-types',
        input,
      ),
    updateType: (slug: string, patch: UpdateAssetTypeInput) =>
      this.request<{ assetType: AssetType; typescriptInterface: string; zodSchemaCode: string }>(
        'PATCH',
        `/v1/asset-types/${encodeURIComponent(slug)}`,
        patch,
      ),
    deleteType: (slug: string) => this.request<void>('DELETE', `/v1/asset-types/${encodeURIComponent(slug)}`),

    /**
     * Define a new Radious asset directly from a Zod v4 z.object(...) schema.
     */
    defineFromZod: <TSchema extends z.ZodObject<z.ZodRawShape>>(input: DefineAssetFromZodInput<TSchema>) => {
      const fields = zodObjectToFields(input.schema, {
        secretFields: input.secretFields,
        nonFilterableFields: input.nonFilterableFields,
        labels: input.labels,
      });
      return this.assets.defineType({
        slug: input.slug,
        name: input.name,
        description: input.description,
        defaultTtlSeconds: input.defaultTtlSeconds,
        globalProperties: input.globalProperties,
        tableColumns: input.tableColumns,
        allowedAreaIds: input.allowedAreaIds,
        outsideAreaPolicy: input.outsideAreaPolicy,
        fields,
      });
    },

    /**
     * Idempotently create or update an asset from a Zod v4 z.object(...) schema (schema-as-code sync).
     */
    syncFromZod: async <TSchema extends z.ZodObject<z.ZodRawShape>>(input: DefineAssetFromZodInput<TSchema>) => {
      const fields = zodObjectToFields(input.schema, {
        secretFields: input.secretFields,
        nonFilterableFields: input.nonFilterableFields,
        labels: input.labels,
      });
      try {
        await this.assets.getType(input.slug);
        return await this.assets.updateType(input.slug, {
          name: input.name,
          description: input.description ?? null,
          defaultTtlSeconds: input.defaultTtlSeconds,
          globalProperties: input.globalProperties,
          tableColumns: input.tableColumns,
          allowedAreaIds: input.allowedAreaIds,
          outsideAreaPolicy: input.outsideAreaPolicy,
          fields,
        });
      } catch (err) {
        if (err instanceof RadiousApiError && err.statusCode === 404) {
          return this.assets.defineType({
            slug: input.slug,
            name: input.name,
            description: input.description,
            defaultTtlSeconds: input.defaultTtlSeconds,
            globalProperties: input.globalProperties,
            tableColumns: input.tableColumns,
            allowedAreaIds: input.allowedAreaIds,
            outsideAreaPolicy: input.outsideAreaPolicy,
            fields,
          });
        }
        throw err;
      }
    },
  };

  readonly locations = {
    get: <TData extends Record<string, unknown> = Record<string, unknown>>(
      locationId: string,
      opts?: { view?: ResponseView; mediaSize?: MediaSizeOption },
    ) => {
      const params = new URLSearchParams();
      if (opts?.view) params.set('view', opts.view);
      if (opts?.mediaSize) params.set('mediaSize', opts.mediaSize);
      const qs = params.toString();
      return this.request<{ entry: AssetEntry<TData>; location: AssetEntry<TData> }>(
        'GET',
        `/v1/locations/${encodeURIComponent(locationId)}${qs ? `?${qs}` : ''}`,
      );
    },
    nearby: <TData extends Record<string, unknown> = Record<string, unknown>>(
      locationId: string,
      query?: NearbyCommonQuery<TData> & { targetAssetType?: string },
    ) =>
      this.request<NearbyResponse<TData>>(
        'POST',
        `/v1/locations/${encodeURIComponent(locationId)}/nearby`,
        query ?? {},
      ),
  };

  readonly entries = {
    upsert: <TData extends Record<string, unknown> = Record<string, unknown>>(
      assetType: string,
      entry: TypedUpsertEntryInput<TData>,
    ) => this.collection<TData>(assetType).upsert(entry),
    update: <TData extends Record<string, unknown> = Record<string, unknown>>(
      assetType: string,
      id: string,
      patch: TypedUpdateEntryInput<TData>,
    ) => this.collection<TData>(assetType).update(id, patch),
    move: (assetType: string, id: string, coords: MoveLocationInput) =>
      this.collection(assetType).move(id, coords),
    nearby: <TData extends Record<string, unknown> = Record<string, unknown>>(
      assetType: string,
      query: TypedNearbyQueryInput<TData>,
    ) => this.collection<TData>(assetType).nearby(query),
    findNearby: <TData extends Record<string, unknown> = Record<string, unknown>>(
      assetType: string,
      query: TypedNearbyQueryInput<TData>,
    ) => this.collection<TData>(assetType).nearby(query),
    get: <TData extends Record<string, unknown> = Record<string, unknown>>(
      assetType: string,
      id: string,
      opts?: { view?: ResponseView; mediaSize?: MediaSizeOption },
    ) => this.collection<TData>(assetType).get(id, opts),
    delete: (assetType: string, id: string) => this.collection(assetType).delete(id),
  };

  readonly zones = {
    list: (filter?: { attachedAssetType?: string; attachedEntryId?: string; onlyActive?: boolean }) => {
      const params = new URLSearchParams();
      if (filter?.attachedAssetType) params.set('attachedAssetType', filter.attachedAssetType);
      if (filter?.attachedEntryId) params.set('attachedEntryId', filter.attachedEntryId);
      if (filter?.onlyActive) params.set('onlyActive', 'true');
      const qs = params.toString();
      return this.request<{ zones: Zone[]; areas: Zone[] }>('GET', `/v1/areas${qs ? `?${qs}` : ''}`);
    },
    get: (idOrSlug: string) =>
      this.request<{ zone: Zone; area: Zone }>('GET', `/v1/areas/${encodeURIComponent(idOrSlug)}`),
    create: (input: CreateZoneInput) =>
      this.request<{ zone: Zone; area: Zone }>('POST', '/v1/areas', input),
    update: (idOrSlug: string, patch: UpdateZoneInput) =>
      this.request<{ zone: Zone; area: Zone }>('PATCH', `/v1/areas/${encodeURIComponent(idOrSlug)}`, patch),
    delete: (idOrSlug: string) =>
      this.request<void>('DELETE', `/v1/areas/${encodeURIComponent(idOrSlug)}`),
    matchPoint: (input: MatchPointZonesInput) =>
      this.request<MatchPointZonesResponse>('POST', '/v1/areas/match', input),
    searchBoundaries: (input: { q: string; country?: string }) => {
      const params = new URLSearchParams({ q: input.q });
      if (input.country) params.set('country', input.country);
      return this.request<{
        query: string;
        googleAssisted: boolean;
        results: BoundarySearchCandidate[];
      }>('GET', `/v1/areas/boundaries/search?${params.toString()}`);
    },
    locations: <TData extends Record<string, unknown> = Record<string, unknown>>(
      areaIdOrSlug: string,
      query?: AreaLocationsQueryInput,
    ) =>
      this.request<AreaResponse<TData>>(
        'POST',
        `/v1/areas/${encodeURIComponent(areaIdOrSlug)}/locations`,
        query ?? {},
      ),
  };

  /** Canonical alias for `zones` — Geofence Areas (Polygons, MultiPolygons, City Boundaries) */
  readonly areas = this.zones;

  readonly webhooks = {
    list: () => this.request<{ webhooks: WebhookEndpoint[] }>('GET', '/v1/webhooks'),
    create: (input: CreateWebhookInput) =>
      this.request<CreatedWebhookResponse>('POST', '/v1/webhooks', input),
    update: (id: string, patch: UpdateWebhookInput) =>
      this.request<{ webhook: WebhookEndpoint }>('PATCH', `/v1/webhooks/${encodeURIComponent(id)}`, patch),
    rerollSecret: (id: string) =>
      this.request<CreatedWebhookResponse>('POST', `/v1/webhooks/${encodeURIComponent(id)}/reroll`),
    delete: (id: string) =>
      this.request<void>('DELETE', `/v1/webhooks/${encodeURIComponent(id)}`),
    sendTest: (id: string, input?: TestWebhookInput) =>
      this.request<{ delivery: WebhookDelivery }>('POST', `/v1/webhooks/${encodeURIComponent(id)}/test`, input ?? {}),
    listDeliveries: (opts?: { webhookId?: string; limit?: number }) => {
      const params = new URLSearchParams();
      if (opts?.webhookId) params.set('webhookId', opts.webhookId);
      if (opts?.limit !== undefined) params.set('limit', String(opts.limit));
      const qs = params.toString();
      return this.request<{ deliveries: WebhookDelivery[] }>(
        'GET',
        `/v1/webhooks/deliveries${qs ? `?${qs}` : ''}`,
      );
    },
    replayDelivery: (webhookId: string, deliveryId: string) =>
      this.request<{ delivery: WebhookDelivery }>(
        'POST',
        `/v1/webhooks/${encodeURIComponent(webhookId)}/deliveries/${encodeURIComponent(deliveryId)}/replay`,
      ),
    verifySignature: verifyWebhookSignature,
  };

  readonly tokens = {
    mintClientToken: (input: MintClientTokenInput) =>
      this.request<ClientTokenResponse>('POST', '/v1/tokens', input),
  };

  readonly media = {
    /**
     * Upload an avatar, gallery image, or video — automatically resized & stored in Cloudflare R2.
     */
    upload: async (
      file: Blob | File,
      opts?: { kind?: MediaKind; filename?: string; alt?: string },
    ): Promise<MediaUploadResponse> => {
      const form = new FormData();
      form.append('file', file, opts?.filename ?? (opts?.kind === 'video' ? 'upload.mp4' : 'upload.png'));
      if (opts?.kind) form.append('kind', opts.kind);
      if (opts?.alt) form.append('alt', opts.alt);

      const headers = this.buildAuthHeaders();
      const res = await this.fetchImpl(`${this.baseUrl}/v1/media/upload`, {
        method: 'POST',
        headers,
        body: form,
      });
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({
          code: 'MEDIA_PROCESSING_ERROR',
          message: res.statusText,
          statusCode: res.status,
        }))) as ApiErrorPayload;
        throw new RadiousApiError(errPayload);
      }
      return (await res.json()) as MediaUploadResponse;
    },

    /**
     * List workspace uploaded media assets (requires a server-side secret API key).
     */
    list: (opts?: { kind?: MediaKind; limit?: number }) => {
      const params = new URLSearchParams();
      if (opts?.kind) params.set('kind', opts.kind);
      if (opts?.limit !== undefined) params.set('limit', String(opts.limit));
      const qs = params.toString();
      return this.request<{ items: MediaLibraryItem[]; storage: 'r2' | 'local'; total: number }>(
        'GET',
        `/v1/media${qs ? `?${qs}` : ''}`,
      );
    },

    /**
     * Permanently delete a workspace media asset and all cached variants (requires a server-side secret API key).
     */
    delete: (mediaId: string) =>
      this.request<void>('DELETE', `/v1/media/${encodeURIComponent(mediaId)}`),

    /**
     * Builds a flexible CDN-cacheable media delivery URL supporting preset sizes OR dynamic
     * width/height/fit/format/quality transforms cached in Cloudflare R2.
     */
    url: (
      mediaOrId: string | { mediaId?: string; deliveryUrl?: string; original: string },
      opts?: MediaUrlOptions,
    ): string => {
      const mediaId = typeof mediaOrId === 'string' ? mediaOrId : mediaOrId.mediaId;
      if (!mediaId) {
        return typeof mediaOrId === 'string' ? mediaOrId : mediaOrId.original;
      }
      const params = new URLSearchParams();
      if (opts?.size) params.set('size', opts.size);
      if (opts?.width !== undefined) params.set('width', String(opts.width));
      if (opts?.height !== undefined) params.set('height', String(opts.height));
      if (opts?.fit) params.set('fit', opts.fit);
      if (opts?.format) params.set('format', opts.format);
      if (opts?.quality !== undefined) params.set('quality', String(opts.quality));
      const qs = params.toString();
      return `${this.baseUrl}/v1/media/${encodeURIComponent(mediaId)}${qs ? `?${qs}` : ''}`;
    },
  };

  readonly images = {
    upload: async (
      file: Blob | File,
      filename = 'upload.png',
    ): Promise<{ images: ImageVariants; mediaId: string; deliveryUrl: string; storage: 'r2' | 'local'; metadata: Record<string, unknown> }> => {
      const res = await this.media.upload(file, { kind: 'image', filename });
      return {
        mediaId: res.mediaId,
        images: res.image!,
        deliveryUrl: res.deliveryUrl,
        storage: res.storage,
        metadata: res.metadata,
      };
    },
  };

  readonly properties = {
    list: () =>
      this.request<{
        properties: SharedProperty[];
        globalPropertiesCatalog: GlobalPropertyCatalogItem[];
      }>('GET', '/v1/properties'),
    get: (id: string) =>
      this.request<{ property: SharedProperty }>(
        'GET',
        `/v1/properties/${encodeURIComponent(id)}`,
      ),
    create: (input: CreateSharedPropertyInput) =>
      this.request<{ property: SharedProperty }>('POST', '/v1/properties', input),
    update: (id: string, patch: UpdateSharedPropertyInput) =>
      this.request<{ property: SharedProperty }>(
        'PATCH',
        `/v1/properties/${encodeURIComponent(id)}`,
        patch,
      ),
    delete: (id: string) =>
      this.request<void>('DELETE', `/v1/properties/${encodeURIComponent(id)}`),
  };

  readonly regions = {
    list: () =>
      this.request<{
        regions: PublicRegionInfo[];
        defaultRegion: SupportedRegionId;
        activeRegions: string[];
        dedicatedProvisioningEnabled: boolean;
        dedicatedGraceDays: number;
      }>('GET', '/v1/regions'),
  };

  readonly account = {
    me: () =>
      this.request<{ account: PublicTenantAccount; storageMode: string }>('GET', '/v1/auth/me'),
  };

  readonly realtime = {
    connect: () => {
      const session = new RadiousRealtimeSession({
        wsUrl: this.wsUrl,
        apiKey: this.options.apiKey,
        publishableKey: this.options.publishableKey,
        token: this.options.token,
        region: this.options.region,
        devAccount: this.options.devAccount,
        WebSocketImpl: this.options.WebSocketImpl,
      });
      return session.connect();
    },
  };

  async getOrConnectRealtime(): Promise<RadiousRealtimeSession> {
    if (!this.sharedRealtime) {
      this.sharedRealtime = await this.realtime.connect();
    }
    return this.sharedRealtime;
  }

  closeRealtime(): void {
    this.sharedRealtime?.close();
    this.sharedRealtime = null;
  }

  private buildAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.options.token) {
      headers.Authorization = `Bearer ${this.options.token}`;
    } else if (this.options.apiKey) {
      headers.Authorization = `Bearer ${this.options.apiKey}`;
    } else if (this.options.publishableKey) {
      headers.Authorization = `Bearer ${this.options.publishableKey}`;
    } else if (this.options.devAccount) {
      headers['X-Radious-Dev-Account'] = this.options.devAccount;
    }
    if (this.options.region) {
      headers['X-Radious-Region'] = this.options.region;
    }
    return headers;
  }

  async request<TResponse>(method: string, path: string, body?: unknown): Promise<TResponse> {
    const headers: Record<string, string> = {
      ...this.buildAuthHeaders(),
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (res.status === 204) {
      return undefined as TResponse;
    }

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const payload: ApiErrorPayload =
        json && typeof json === 'object' && 'code' in json
          ? (json as ApiErrorPayload)
          : {
              code: 'INTERNAL_ERROR',
              message: res.statusText || 'Radious API request failed',
              statusCode: res.status,
            };
      throw new RadiousApiError(payload);
    }

    return json as TResponse;
  }
}

/**
 * Convenience factory for Next.js / browser direct frontends using a read-only Publishable API key (rad_pk_...).
 */
export function createPublishableClient(
  options: Omit<RadiousClientOptions, 'apiKey'> & { publishableKey: string },
): RadiousClient {
  return new RadiousClient({
    ...options,
    publishableKey: options.publishableKey,
  });
}

/**
 * Ergonomic strongly typed helper for defining an asset schema in customer codebases.
 */
export function defineAssetSchema<const T extends CreateAssetTypeInput>(schema: T): T {
  return schema;
}
