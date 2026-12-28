import { z } from 'zod';
import {
  AreaStatusSchema,
  AssetStatusSchema,
  CoordinatesSchema,
  GoogleBoundaryFeatureTypeSchema,
  MediaSizeOptionSchema,
  ResponseViewSchema,
  SlugSchema,
  type Coordinates,
} from './common.js';
import { AssetEntrySchema, SortOptionSchema, WhereFilterSchema } from './entry.js';

export const ZoneShapeSchema = z.enum(['polygon', 'circle']);
export type ZoneShape = z.infer<typeof ZoneShapeSchema>;

export const CoordinateTupleSchema = z.tuple([
  z.number().finite().min(-180, 'Longitude must be >= -180').max(180, 'Longitude must be <= 180'),
  z.number().finite().min(-90, 'Latitude must be >= -90').max(90, 'Latitude must be <= 90'),
]);
export type CoordinateTuple = z.infer<typeof CoordinateTupleSchema>;

function closeRing(coords: CoordinateTuple[]): CoordinateTuple[] {
  const ring = [...coords];
  if (ring.length >= 3) {
    const first = ring[0]!;
    const last = ring[ring.length - 1]!;
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([first[0], first[1]]);
    }
  }
  return ring;
}

export const GeoJsonPolygonSchema = z
  .object({
    type: z.literal('Polygon'),
    coordinates: z.array(z.array(CoordinateTupleSchema).min(3, 'Polygon ring needs at least 3 vertices')).min(1),
  })
  .transform((poly) => ({
    type: 'Polygon' as const,
    coordinates: poly.coordinates.map((ring) => closeRing(ring)),
  }))
  .refine(
    (poly) => poly.coordinates.every((ring) => ring.length >= 4),
    'Each polygon ring must contain at least 3 distinct points',
  );
export type GeoJsonPolygon = z.infer<typeof GeoJsonPolygonSchema>;

export const GeoJsonMultiPolygonSchema = z
  .object({
    type: z.literal('MultiPolygon'),
    coordinates: z
      .array(
        z.array(z.array(CoordinateTupleSchema).min(3, 'Polygon ring needs at least 3 vertices')).min(1),
      )
      .min(1, 'MultiPolygon must contain at least one polygon'),
  })
  .transform((mp) => ({
    type: 'MultiPolygon' as const,
    coordinates: mp.coordinates.map((poly) => poly.map((ring) => closeRing(ring))),
  }))
  .refine(
    (mp) => mp.coordinates.every((poly) => poly.every((ring) => ring.length >= 4)),
    'Each polygon ring in MultiPolygon must contain at least 3 distinct points',
  );
export type GeoJsonMultiPolygon = z.infer<typeof GeoJsonMultiPolygonSchema>;

export const GeoJsonAreaGeometrySchema = z.union([GeoJsonPolygonSchema, GeoJsonMultiPolygonSchema]);
export type GeoJsonAreaGeometry = z.infer<typeof GeoJsonAreaGeometrySchema>;

export const AreaSourceSchema = z.object({
  kind: z.enum(['custom', 'google', 'osm', 'geojson', 'api']),
  osmId: z.string().max(64).optional(),
  osmType: z.string().max(32).optional(),
  googlePlaceId: z.string().max(128).optional(),
  googleFeatureType: GoogleBoundaryFeatureTypeSchema.optional(),
  displayName: z.string().max(240).optional(),
  attribution: z.string().max(240).optional(),
});
export type AreaSource = z.infer<typeof AreaSourceSchema>;

export const BboxSchema = z
  .tuple([
    z.number().finite().min(-180).max(180),
    z.number().finite().min(-90).max(90),
    z.number().finite().min(-180).max(180),
    z.number().finite().min(-90).max(90),
  ])
  .refine(([minLongitude, minLatitude, maxLongitude, maxLatitude]) => minLongitude < maxLongitude && minLatitude < maxLatitude, {
    message: 'Bounding box must be [minLongitude, minLatitude, maxLongitude, maxLatitude] with min < max',
  });
export type Bbox = z.infer<typeof BboxSchema>;

const ZoneColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code like #eb5628')
  .default('#eb5628');

export const CreateZoneBaseSchema = z.object({
  name: z.string().min(1, 'Area name is required').max(120),
  slug: SlugSchema.optional(),
  description: z.string().max(500).nullable().optional(),
  shape: ZoneShapeSchema.default('polygon'),
  polygon: GeoJsonPolygonSchema.optional(),
  geometry: GeoJsonAreaGeometrySchema.optional(),
  center: CoordinatesSchema.optional(),
  radiusMeters: z.number().finite().positive().max(250_000).optional(),
  color: ZoneColorSchema.optional(),
  attachedAssetType: SlugSchema.nullable().optional(),
  attachedEntryId: z.string().min(1).max(128).nullable().optional(),
  active: z.boolean().default(true),
  source: AreaSourceSchema.nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const CreateZoneSchema = CreateZoneBaseSchema.superRefine((val, ctx) => {
  if (val.shape === 'polygon' && !val.polygon && !val.geometry) {
    ctx.addIssue({
      code: 'custom',
      path: ['polygon'],
      message: 'A GeoJSON Polygon or MultiPolygon ("polygon" or "geometry") is required when shape is "polygon"',
    });
  }
  if (val.shape === 'circle') {
    if (!val.center) {
      ctx.addIssue({
        code: 'custom',
        path: ['center'],
        message: 'A center { longitude, latitude } is required when shape is "circle"',
      });
    }
    if (!val.radiusMeters) {
      ctx.addIssue({
        code: 'custom',
        path: ['radiusMeters'],
        message: 'radiusMeters is required when shape is "circle"',
      });
    }
  }
  if ((val.attachedAssetType && !val.attachedEntryId) || (!val.attachedAssetType && val.attachedEntryId)) {
    ctx.addIssue({
      code: 'custom',
      path: ['attachedEntryId'],
      message: 'Both attachedAssetType and attachedEntryId must be provided together',
    });
  }
});
export type CreateZoneInput = z.input<typeof CreateZoneSchema>;
export type CreateZone = z.infer<typeof CreateZoneSchema>;

export const UpdateZoneSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(500).nullable().optional(),
  shape: ZoneShapeSchema.optional(),
  polygon: GeoJsonPolygonSchema.optional(),
  geometry: GeoJsonAreaGeometrySchema.optional(),
  center: CoordinatesSchema.optional(),
  radiusMeters: z.number().finite().positive().max(250_000).nullable().optional(),
  color: ZoneColorSchema.optional(),
  attachedAssetType: SlugSchema.nullable().optional(),
  attachedEntryId: z.string().min(1).max(128).nullable().optional(),
  active: z.boolean().optional(),
  source: AreaSourceSchema.nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type UpdateZoneInput = z.input<typeof UpdateZoneSchema>;
export type UpdateZone = z.infer<typeof UpdateZoneSchema>;

export const ZoneSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  shape: ZoneShapeSchema,
  polygon: GeoJsonPolygonSchema,
  geometry: GeoJsonAreaGeometrySchema.optional(),
  center: CoordinatesSchema,
  radiusMeters: z.number().positive().nullable(),
  color: z.string(),
  attachedAssetType: SlugSchema.nullable(),
  attachedEntryId: z.string().nullable(),
  active: z.boolean(),
  source: AreaSourceSchema.nullable().optional(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Zone = z.infer<typeof ZoneSchema>;
export type Area = Zone;

export const AreaQueryBaseSchema = z.object({
  zoneId: z.string().min(1).optional(),
  areaId: z.string().min(1).optional(),
  polygon: GeoJsonPolygonSchema.optional(),
  geometry: GeoJsonAreaGeometrySchema.optional(),
  bbox: BboxSchema.optional(),
  q: z.string().trim().max(120).optional(),
  status: z.union([AssetStatusSchema, z.array(AssetStatusSchema).min(1)]).optional(),
  areaStatus: z.union([AreaStatusSchema, z.array(AreaStatusSchema).min(1)]).optional(),
  includeOutsideAreas: z.boolean().default(false),
  where: WhereFilterSchema.optional(),
  includeExpired: z.boolean().default(false),
  view: ResponseViewSchema.optional(),
  mediaSize: MediaSizeOptionSchema.default('all'),
  sort: SortOptionSchema.default('closest'),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).max(10_000).default(0),
});

export function refineAreaQueryShape(
  val: Pick<z.infer<typeof AreaQueryBaseSchema>, 'zoneId' | 'areaId' | 'polygon' | 'geometry' | 'bbox'>,
  ctx: z.RefinementCtx,
): void {
  const hasId = Boolean(val.zoneId || val.areaId);
  const hasGeom = Boolean(val.polygon || val.geometry);
  const hasBbox = Boolean(val.bbox);
  const count = Number(hasId) + Number(hasGeom) + Number(hasBbox);
  if (count === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['zoneId'],
      message: 'Specify one area target: "areaId" / "zoneId", "geometry" / "polygon", or "bbox"',
    });
  } else if (count > 1) {
    ctx.addIssue({
      code: 'custom',
      path: ['zoneId'],
      message: 'Specify only one of "areaId"/"zoneId", "geometry"/"polygon", or "bbox"',
    });
  }
}

export const AreaQuerySchema = AreaQueryBaseSchema.superRefine(refineAreaQueryShape);
export type AreaQueryInput = z.input<typeof AreaQuerySchema>;
export type AreaQuery = z.infer<typeof AreaQuerySchema>;

export const AreaLocationsQuerySchema = z.object({
  assetType: SlugSchema.optional(),
  q: z.string().trim().max(120).optional(),
  status: z.union([AssetStatusSchema, z.array(AssetStatusSchema).min(1)]).optional(),
  areaStatus: z.union([AreaStatusSchema, z.array(AreaStatusSchema).min(1)]).optional(),
  includeOutsideAreas: z.boolean().default(false),
  where: WhereFilterSchema.optional(),
  includeExpired: z.boolean().default(false),
  view: ResponseViewSchema.optional(),
  mediaSize: MediaSizeOptionSchema.default('all'),
  sort: SortOptionSchema.default('closest'),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).max(10_000).default(0),
});
export type AreaLocationsQueryInput = z.input<typeof AreaLocationsQuerySchema>;
export type AreaLocationsQuery = z.infer<typeof AreaLocationsQuerySchema>;

export const AreaResultItemSchema = z.object({
  distanceToCenterMeters: z.number().nonnegative(),
  entry: AssetEntrySchema,
});
export type AreaResultItem<TData extends Record<string, unknown> = Record<string, unknown>> = {
  distanceToCenterMeters: number;
  entry: import('./entry.js').AssetEntry<TData>;
};

export const AreaResponseSchema = z.object({
  items: z.array(AreaResultItemSchema),
  total: z.number().int().nonnegative(),
  zone: ZoneSchema.optional(),
  area: ZoneSchema.optional(),
  center: CoordinatesSchema,
  tookMs: z.number().nonnegative(),
  shardId: z.string(),
});
export type AreaResponse<TData extends Record<string, unknown> = Record<string, unknown>> = {
  items: AreaResultItem<TData>[];
  total: number;
  zone?: Zone;
  area?: Zone;
  center: Coordinates;
  tookMs: number;
  shardId: string;
};

export const MatchPointZonesSchema = z.object({
  longitude: z.number().finite().min(-180).max(180),
  latitude: z.number().finite().min(-90).max(90),
  attachedAssetType: SlugSchema.optional(),
  attachedEntryId: z.string().min(1).optional(),
  onlyActive: z.boolean().default(true),
});
export type MatchPointZonesInput = z.input<typeof MatchPointZonesSchema>;
export type MatchPointZones = z.infer<typeof MatchPointZonesSchema>;

export const MatchPointZonesResponseSchema = z.object({
  point: CoordinatesSchema,
  zones: z.array(ZoneSchema),
  tookMs: z.number().nonnegative(),
});
export type MatchPointZonesResponse = z.infer<typeof MatchPointZonesResponseSchema>;

export const BoundarySearchCandidateSchema = z.object({
  id: z.string(),
  name: z.string(),
  displayName: z.string(),
  adminLevel: z.string().optional(),
  countryCode: z.string().optional(),
  geometry: GeoJsonAreaGeometrySchema,
  center: CoordinatesSchema,
  bbox: BboxSchema,
  vertexCount: z.number().int().nonnegative(),
  source: AreaSourceSchema,
});
export type BoundarySearchCandidate = z.infer<typeof BoundarySearchCandidateSchema>;
