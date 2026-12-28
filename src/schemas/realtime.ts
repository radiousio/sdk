import { z } from 'zod';
import {
  AreaStatusSchema,
  AssetStatusSchema,
  CoordinatesSchema,
  LocationSchema,
  MediaSizeOptionSchema,
  SlugSchema,
  TelemetrySchema,
  type AreaStatus,
  type Coordinates,
  type Location,
} from './common.js';
import {
  AssetEntrySchema,
  MoveLocationSchema,
  NearbyResultItemSchema,
  UpdateEntrySchema,
  WhereFilterSchema,
} from './entry.js';

export const WatchNearbyParamsBaseSchema = z.object({
  assetType: SlugSchema,
  longitude: z.number().finite().min(-180).max(180).optional(),
  latitude: z.number().finite().min(-90).max(90).optional(),
  locationId: z.string().min(1).optional(),
  locationAssetType: SlugSchema.optional(),
  areaId: z.string().min(1).optional(),
  zoneId: z.string().min(1).optional(),
  radiusMeters: z.number().finite().positive().max(20_000_000).default(5000),
  excludeSelf: z.boolean().default(true),
  q: z.string().trim().max(120).optional(),
  status: z.union([AssetStatusSchema, z.array(AssetStatusSchema).min(1)]).optional(),
  areaStatus: z.union([AreaStatusSchema, z.array(AreaStatusSchema).min(1)]).optional(),
  includeOutsideAreas: z.boolean().default(false),
  where: WhereFilterSchema.optional(),
  mediaSize: MediaSizeOptionSchema.default('all'),
  throttleMs: z.number().int().min(0).max(10_000).default(150),
});

export const WatchNearbyParamsSchema = WatchNearbyParamsBaseSchema.superRefine((val, ctx) => {
  const hasCoords = val.longitude !== undefined || val.latitude !== undefined;
  if ((val.longitude !== undefined) !== (val.latitude !== undefined)) {
    ctx.addIssue({
      code: 'custom',
      path: [val.longitude !== undefined ? 'latitude' : 'longitude'],
      message: 'Both "longitude" and "latitude" must be provided together',
    });
    return;
  }
  const hasLocation = Boolean(val.locationId);
  const hasArea = Boolean(val.areaId || val.zoneId);
  const modes = Number(hasCoords) + Number(hasLocation) + Number(hasArea);
  if (modes === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['longitude'],
      message: 'Provide coordinates ("longitude" & "latitude"), "locationId", or "areaId"/"zoneId"',
    });
  } else if (modes > 1) {
    ctx.addIssue({
      code: 'custom',
      path: ['longitude'],
      message: 'Specify only one watch mode: coordinates, "locationId", or "areaId"/"zoneId"',
    });
  }
});
export type WatchNearbyParams = z.infer<typeof WatchNearbyParamsSchema>;
export type WatchNearbyParamsInput = z.input<typeof WatchNearbyParamsSchema>;

export const WsClientMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('subscribe'),
    subscriptionId: z.string().min(1).max(64),
    params: WatchNearbyParamsSchema,
  }),
  z.object({
    type: z.literal('update_query'),
    subscriptionId: z.string().min(1).max(64),
    params: WatchNearbyParamsBaseSchema.partial().omit({ assetType: true }),
  }),
  z.object({
    type: z.literal('unsubscribe'),
    subscriptionId: z.string().min(1).max(64),
  }),
  z.object({
    type: z.literal('move'),
    requestId: z.string().max(64).optional(),
    assetType: SlugSchema,
    id: z.string().min(1),
    payload: MoveLocationSchema,
  }),
  z.object({
    type: z.literal('update'),
    requestId: z.string().max(64).optional(),
    assetType: SlugSchema,
    id: z.string().min(1),
    patch: UpdateEntrySchema,
  }),
  z.object({
    type: z.literal('ping'),
    ts: z.number().optional(),
  }),
]);
export type WsClientMessage = z.infer<typeof WsClientMessageSchema>;

export const ExitReasonSchema = z.enum(['out_of_range', 'out_of_area', 'filter_mismatch', 'deleted', 'expired']);
export type ExitReason = z.infer<typeof ExitReasonSchema>;

export const WsServerEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('ready'),
    connectionId: z.string(),
    tenantId: z.string(),
    shardId: z.string(),
    serverTime: z.string().datetime(),
  }),
  z.object({
    type: z.literal('snapshot'),
    subscriptionId: z.string(),
    assetType: SlugSchema,
    items: z.array(NearbyResultItemSchema),
    serverTime: z.string().datetime(),
  }),
  z.object({
    type: z.literal('entered'),
    subscriptionId: z.string(),
    assetType: SlugSchema,
    item: NearbyResultItemSchema,
    serverTime: z.string().datetime(),
  }),
  z.object({
    type: z.literal('moved'),
    subscriptionId: z.string(),
    assetType: SlugSchema,
    id: z.string(),
    externalId: z.string().nullable(),
    name: z.string(),
    title: z.string().optional(),
    areaStatus: AreaStatusSchema.optional(),
    location: LocationSchema,
    previousLocation: CoordinatesSchema.nullable(),
    telemetry: TelemetrySchema.nullable(),
    distanceMeters: z.number().nonnegative(),
    previousDistanceMeters: z.number().nonnegative().nullable().optional(),
    expiresAt: z.string().datetime().nullable(),
    serverTime: z.string().datetime(),
  }),
  z.object({
    type: z.literal('updated'),
    subscriptionId: z.string(),
    assetType: SlugSchema,
    item: NearbyResultItemSchema,
    serverTime: z.string().datetime(),
  }),
  z.object({
    type: z.literal('exited'),
    subscriptionId: z.string(),
    assetType: SlugSchema,
    id: z.string(),
    reason: ExitReasonSchema,
    serverTime: z.string().datetime(),
  }),
  z.object({
    type: z.literal('ack'),
    requestId: z.string().optional(),
    id: z.string(),
    persisted: z.boolean(),
    serverTime: z.string().datetime(),
  }),
  z.object({
    type: z.literal('error'),
    requestId: z.string().optional(),
    code: z.string(),
    message: z.string(),
  }),
  z.object({
    type: z.literal('pong'),
    ts: z.number().optional(),
    serverTime: z.string().datetime(),
  }),
]);
export type WsServerEvent = z.infer<typeof WsServerEventSchema>;

export type RealtimeNearbyEvent<TData extends Record<string, unknown> = Record<string, unknown>> =
  | {
      type: 'snapshot';
      subscriptionId: string;
      assetType: string;
      items: Array<{ distanceMeters: number; entry: Omit<z.infer<typeof AssetEntrySchema>, 'data'> & { data: TData } }>;
      serverTime: string;
    }
  | {
      type: 'entered';
      subscriptionId: string;
      assetType: string;
      item: { distanceMeters: number; entry: Omit<z.infer<typeof AssetEntrySchema>, 'data'> & { data: TData } };
      serverTime: string;
    }
  | {
      type: 'moved';
      subscriptionId: string;
      assetType: string;
      id: string;
      externalId: string | null;
      name: string;
      title?: string;
      areaStatus?: AreaStatus;
      location: Location;
      previousLocation: Coordinates | null;
      telemetry: z.infer<typeof TelemetrySchema> | null;
      distanceMeters: number;
      previousDistanceMeters?: number | null;
      expiresAt: string | null;
      serverTime: string;
    }
  | {
      type: 'updated';
      subscriptionId: string;
      assetType: string;
      item: { distanceMeters: number; entry: Omit<z.infer<typeof AssetEntrySchema>, 'data'> & { data: TData } };
      serverTime: string;
    }
  | {
      type: 'exited';
      subscriptionId: string;
      assetType: string;
      id: string;
      reason: ExitReason;
      serverTime: string;
    };
