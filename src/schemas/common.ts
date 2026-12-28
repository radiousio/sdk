import { z } from 'zod';

/**
 * Pure WGS-84 geographic coordinate pair using canonical full property names (`longitude`, `latitude`).
 */
export const CoordinatesSchema = z.object({
  longitude: z
    .number()
    .finite()
    .min(-180, 'Longitude must be >= -180')
    .max(180, 'Longitude must be <= 180'),
  latitude: z
    .number()
    .finite()
    .min(-90, 'Latitude must be >= -90')
    .max(90, 'Latitude must be <= 90'),
});
export type Coordinates = z.infer<typeof CoordinatesSchema>;

/**
 * Unified Location global property object combining WGS-84 coordinates (`longitude`, `latitude`)
 * with structured street address and indoor location details (`floor`, `room`).
 */
export const LocationSchema = CoordinatesSchema.extend({
  formatted: z.string().trim().max(320).optional(),
  street: z.string().trim().max(160).optional(),
  houseNumber: z.string().trim().max(40).optional(),
  zipcode: z.string().trim().max(32).optional(),
  city: z.string().trim().max(120).optional(),
  region: z.string().trim().max(120).optional(),
  country: z.string().trim().max(80).optional(),
  floor: z.string().trim().max(40).optional(),
  room: z.string().trim().max(64).optional(),
});
export type Location = z.infer<typeof LocationSchema>;

export const HeadingSourceSchema = z.enum(['reported', 'derived']);
export type HeadingSource = z.infer<typeof HeadingSourceSchema>;

export const TelemetrySchema = z.object({
  heading: z.number().finite().min(0).max(360).optional(),
  speedMps: z.number().finite().min(0).max(500).optional(),
  accuracyMeters: z.number().finite().min(0).max(50_000).optional(),
  lastMovedAt: z.string().datetime().optional(),
  previousMovedAt: z.string().datetime().optional(),
  headingSource: HeadingSourceSchema.optional(),
});
export type Telemetry = z.infer<typeof TelemetrySchema>;

const ImageUrlSchema = z.string().min(1).max(2048);

export const MediaKindSchema = z.enum(['avatar', 'image', 'video']);
export type MediaKind = z.infer<typeof MediaKindSchema>;

export const MediaSizeOptionSchema = z.enum(['all', 'small', 'medium', 'large', 'original']);
export type MediaSizeOption = z.infer<typeof MediaSizeOptionSchema>;

export const ResponseViewSchema = z.enum(['public', 'all']);
export type ResponseView = z.infer<typeof ResponseViewSchema>;

export const ImageVariantsSchema = z.object({
  mediaId: z.string().min(1).max(128).optional(),
  original: ImageUrlSchema,
  large: ImageUrlSchema,
  medium: ImageUrlSchema,
  small: ImageUrlSchema,
  alt: z.string().max(240).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  deliveryUrl: ImageUrlSchema.optional(),
});
export type ImageVariants = z.infer<typeof ImageVariantsSchema>;

/**
 * Allows supplying either full variants or just `{ original }` (which expands to all four sizes
 * or gets resized via the upload endpoint).
 */
export const ImageVariantsInputSchema = z
  .object({
    mediaId: z.string().min(1).max(128).optional(),
    small: ImageUrlSchema.optional(),
    medium: ImageUrlSchema.optional(),
    large: ImageUrlSchema.optional(),
    original: ImageUrlSchema,
    alt: z.string().max(240).optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    deliveryUrl: ImageUrlSchema.optional(),
  })
  .transform((val): ImageVariants => ({
    ...(val.mediaId ? { mediaId: val.mediaId } : {}),
    original: val.original,
    large: val.large ?? val.original,
    medium: val.medium ?? val.original,
    small: val.small ?? val.original,
    ...(val.alt !== undefined ? { alt: val.alt } : {}),
    ...(val.width !== undefined ? { width: val.width } : {}),
    ...(val.height !== undefined ? { height: val.height } : {}),
    ...(val.deliveryUrl ? { deliveryUrl: val.deliveryUrl } : {}),
  }));

export const AvatarVariantsSchema = z.object({
  mediaId: z.string().min(1).max(128).optional(),
  small: ImageUrlSchema,
  medium: ImageUrlSchema,
  large: ImageUrlSchema,
  original: ImageUrlSchema,
  alt: z.string().max(240).optional(),
  deliveryUrl: ImageUrlSchema.optional(),
});
export type AvatarVariants = z.infer<typeof AvatarVariantsSchema>;

export const AvatarVariantsInputSchema = z
  .object({
    mediaId: z.string().min(1).max(128).optional(),
    small: ImageUrlSchema.optional(),
    medium: ImageUrlSchema.optional(),
    large: ImageUrlSchema.optional(),
    original: ImageUrlSchema,
    alt: z.string().max(240).optional(),
    deliveryUrl: ImageUrlSchema.optional(),
  })
  .transform((val): AvatarVariants => ({
    ...(val.mediaId ? { mediaId: val.mediaId } : {}),
    small: val.small ?? val.original,
    medium: val.medium ?? val.original,
    large: val.large ?? val.original,
    original: val.original,
    ...(val.alt !== undefined ? { alt: val.alt } : {}),
    ...(val.deliveryUrl ? { deliveryUrl: val.deliveryUrl } : {}),
  }));

export const MediaVideoItemSchema = z.object({
  mediaId: z.string().min(1).max(128).optional(),
  small: ImageUrlSchema.optional(),
  medium: ImageUrlSchema.optional(),
  large: ImageUrlSchema.optional(),
  original: ImageUrlSchema,
  poster: ImageUrlSchema.optional(),
  alt: z.string().max(240).optional(),
  durationSeconds: z.number().nonnegative().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  mimeType: z.string().max(120).optional(),
  deliveryUrl: ImageUrlSchema.optional(),
});
export type MediaVideoItem = z.infer<typeof MediaVideoItemSchema>;

export const MediaLibraryItemSchema = z.object({
  id: z.string(),
  kind: MediaKindSchema,
  storage: z.enum(['r2', 'local']),
  mimeType: z.string(),
  bytes: z.number().int().nonnegative(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  durationSeconds: z.number().nonnegative().nullable(),
  deliveryUrl: z.string(),
  previewUrl: z.string(),
  variants: z.record(z.string(), z.string()),
  createdAt: z.string().datetime(),
});
export type MediaLibraryItem = z.infer<typeof MediaLibraryItemSchema>;

export const AssetStatusSchema = z.enum(['active', 'inactive', 'draft', 'archived']);
export type AssetStatus = z.infer<typeof AssetStatusSchema>;

/**
 * System-computed geographic eligibility of an entry relative to its asset type's operating areas.
 * Kept strictly separate from manual lifecycle `status` so moving out of bounds or editing
 * operating areas never corrupts customer-managed `active` / `inactive` / `draft` / `archived` state.
 */
export const AreaStatusSchema = z.enum(['inside', 'outside', 'unrestricted']);
export type AreaStatus = z.infer<typeof AreaStatusSchema>;

/**
 * Policy governing writes outside an asset type's configured operating areas (`allowedAreaIds`):
 * - `reject`: reject creates, updates, and `.move()` outside operating areas (422 OUTSIDE_OPERATING_AREA)
 * - `allow_updates`: reject creating new locations outside operating areas, but accept updates & `.move()`
 *   and mark `areaStatus: 'outside'` (hidden from nearby/area search until back inside)
 * - `allow_all`: accept creates, updates, and `.move()` anywhere, automatically marking out-of-area
 *   entries as `areaStatus: 'outside'` (hidden from nearby/area search until inside an active operating area)
 */
export const OutsideAreaPolicySchema = z.enum(['reject', 'allow_updates', 'allow_all']);
export type OutsideAreaPolicy = z.infer<typeof OutsideAreaPolicySchema>;

export const SlugSchema = z
  .string()
  .min(1, 'Slug is required')
  .max(80, 'Slug must be at most 80 characters')
  .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, hyphens, or underscores');

export const RadiousErrorCodeSchema = z.enum([
  'UNAUTHORIZED',
  'INVALID_API_KEY',
  'INVALID_CLIENT_TOKEN',
  'INSUFFICIENT_SCOPE',
  'FORBIDDEN',
  'NOT_FOUND',
  'ASSET_TYPE_NOT_FOUND',
  'ENTRY_NOT_FOUND',
  'ZONE_NOT_FOUND',
  'OUTSIDE_OPERATING_AREA',
  'WEBHOOK_NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'SCHEMA_VALIDATION_ERROR',
  'INVALID_FILTER',
  'INVALID_SORT',
  'QUOTA_ENTRIES_EXCEEDED',
  'QUOTA_CALLS_EXCEEDED',
  'QUOTA_ASSET_TYPES_EXCEEDED',
  'QUOTA_REALTIME_CONNECTIONS_EXCEEDED',
  'QUOTA_ZONES_EXCEEDED',
  'QUOTA_WEBHOOKS_EXCEEDED',
  'IMAGE_PROCESSING_ERROR',
  'MEDIA_PROCESSING_ERROR',
  'BOUNDARY_LOOKUP_ERROR',
  'STORAGE_UNAVAILABLE',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
]);
export type RadiousErrorCode = z.infer<typeof RadiousErrorCodeSchema>;

export const ValidationIssueSchema = z.object({
  path: z.string(),
  message: z.string(),
  code: z.string().optional(),
});
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

export const GoogleBoundaryFeatureTypeSchema = z.enum([
  'COUNTRY',
  'ADMINISTRATIVE_AREA_LEVEL_1',
  'ADMINISTRATIVE_AREA_LEVEL_2',
  'LOCALITY',
  'POSTAL_CODE',
  'SCHOOL_DISTRICT',
]);
export type GoogleBoundaryFeatureType = z.infer<typeof GoogleBoundaryFeatureTypeSchema>;

export const PlacePredictionSchema = z.object({
  placeId: z.string(),
  label: z.string(),
  secondaryLabel: z.string().optional(),
  fullText: z.string().optional(),
  types: z.array(z.string()).optional(),
  googleFeatureType: GoogleBoundaryFeatureTypeSchema.optional(),
});
export type PlacePrediction = z.infer<typeof PlacePredictionSchema>;

export const PlaceSuggestionSchema = z.object({
  id: z.string(),
  placeId: z.string().optional(),
  label: z.string(),
  secondaryLabel: z.string().optional(),
  longitude: z.number().finite().min(-180).max(180),
  latitude: z.number().finite().min(-90).max(90),
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  types: z.array(z.string()).optional(),
  googleFeatureType: GoogleBoundaryFeatureTypeSchema.optional(),
});
export type PlaceSuggestion = z.infer<typeof PlaceSuggestionSchema>;

export const ApiErrorPayloadSchema = z.object({
  code: RadiousErrorCodeSchema,
  message: z.string(),
  statusCode: z.number().int(),
  issues: z.array(ValidationIssueSchema).optional(),
  requestId: z.string().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ApiErrorPayload = z.infer<typeof ApiErrorPayloadSchema>;
