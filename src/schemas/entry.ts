import { z } from 'zod';
import {
  AreaStatusSchema,
  AssetStatusSchema,
  AvatarVariantsInputSchema,
  AvatarVariantsSchema,
  CoordinatesSchema,
  ImageVariantsSchema,
  LocationSchema,
  MediaSizeOptionSchema,
  MediaVideoItemSchema,
  ResponseViewSchema,
  SlugSchema,
  TelemetrySchema,
  type AreaStatus,
  type AvatarVariants,
  type Coordinates,
  type ImageVariants,
  type Location,
  type MediaSizeOption,
  type MediaVideoItem,
} from './common.js';
import { getFieldVisibility, type AssetType, type FieldDefinition } from './asset-type.js';
import {
  GLOBAL_FILTER_DESCRIPTORS,
  GlobalAvailabilityInputSchema,
  GlobalAvailabilitySchema,
  GlobalCapacitySchema,
  GlobalCategorySchema,
  GlobalContactSchema,
  GlobalLinksSchema,
  GlobalOpeningHoursSchema,
  GlobalOwnerSchema,
  GlobalPriceSchema,
  GlobalRatingSchema,
  GlobalScheduleSchema,
  GlobalTagsSchema,
  ImagesGalleryInputSchema,
  ImagesGallerySchema,
  normalizeGlobalProperties,
  VideosGallerySchema,
  type GlobalPropertiesConfig,
  type GlobalPropertyKey,
} from './global-properties.js';
import { slugify } from '../geo.js';

export const FilterValueSchema = z.union([z.string(), z.number(), z.boolean()]);
export type FilterValue = z.infer<typeof FilterValueSchema>;

export const FilterClauseSchema = z
  .object({
    eq: FilterValueSchema.optional(),
    neq: FilterValueSchema.optional(),
    gt: z.union([z.number(), z.string()]).optional(),
    gte: z.union([z.number(), z.string()]).optional(),
    lt: z.union([z.number(), z.string()]).optional(),
    lte: z.union([z.number(), z.string()]).optional(),
    in: z.array(FilterValueSchema).min(1).max(200).optional(),
    nin: z.array(FilterValueSchema).min(1).max(200).optional(),
    contains: z.string().min(1).max(120).optional(),
    exists: z.boolean().optional(),
  })
  .refine(
    (clause) => Object.values(clause).some((v) => v !== undefined),
    'Filter clause must specify at least one operator (eq, neq, gt, gte, lt, lte, in, nin, contains, exists)',
  );
export type FilterClause = z.infer<typeof FilterClauseSchema>;

export const WhereFilterSchema = z.record(z.string(), FilterClauseSchema);
export type WhereFilter = z.infer<typeof WhereFilterSchema>;

export interface GlobalWhereFilter {
  id?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  externalId?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  status?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  areaStatus?: { eq?: AreaStatus; neq?: AreaStatus; in?: AreaStatus[]; nin?: AreaStatus[]; exists?: boolean };
  title?: { eq?: string; neq?: string; contains?: string; exists?: boolean };
  name?: { eq?: string; neq?: string; contains?: string; exists?: boolean };
  description?: { contains?: string; exists?: boolean };
  'location.street'?: { eq?: string; contains?: string; exists?: boolean };
  'location.houseNumber'?: { eq?: string; contains?: string; exists?: boolean };
  'location.zipcode'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; contains?: string; exists?: boolean };
  'location.city'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; contains?: string; exists?: boolean };
  'location.region'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; contains?: string; exists?: boolean };
  'location.country'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; contains?: string; exists?: boolean };
  'location.floor'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; contains?: string; exists?: boolean };
  'location.room'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; contains?: string; exists?: boolean };
  category?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  availability?: { eq?: boolean; neq?: boolean; exists?: boolean };
  'availability.available'?: { eq?: boolean; neq?: boolean; exists?: boolean };
  'availability.state'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  price?: { eq?: number; neq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  'price.amount'?: { eq?: number; neq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  'price.currency'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  'price.unit'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  rating?: { eq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  'rating.score'?: { eq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  'rating.count'?: { eq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  tags?: { contains?: string; exists?: boolean };
  featured?: { eq?: boolean; neq?: boolean; exists?: boolean };
  capacity?: { eq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  'capacity.max'?: { eq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  'capacity.current'?: { eq?: number; gt?: number; gte?: number; lt?: number; lte?: number; exists?: boolean };
  'schedule.startsAt'?: { gt?: string; gte?: string; lt?: string; lte?: string; exists?: boolean };
  'schedule.endsAt'?: { gt?: string; gte?: string; lt?: string; lte?: string; exists?: boolean };
  'owner.id'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  'owner.type'?: { eq?: string; neq?: string; in?: string[]; nin?: string[]; exists?: boolean };
  'owner.name'?: { eq?: string; contains?: string; exists?: boolean };
  verified?: { eq?: boolean; neq?: boolean; exists?: boolean };
}

/**
 * Strongly typed filter helper for SDK consumers (supports custom schema fields + global reserved properties).
 */
export type TypedWhereFilter<TData extends Record<string, unknown>> = {
  [K in keyof TData]?: TData[K] extends number
    ? { eq?: number; neq?: number; gt?: number; gte?: number; lt?: number; lte?: number; in?: number[]; nin?: number[]; exists?: boolean }
    : TData[K] extends boolean
      ? { eq?: boolean; neq?: boolean; exists?: boolean }
      : TData[K] extends string[]
        ? { contains?: string; exists?: boolean }
        : TData[K] extends string
          ? { eq?: TData[K]; neq?: TData[K]; gt?: string; gte?: string; lt?: string; lte?: string; in?: TData[K][]; nin?: TData[K][]; contains?: string; exists?: boolean }
          : FilterClause;
} & Partial<Omit<GlobalWhereFilter, keyof TData>>;

export const UpsertEntrySchema = z
  .object({
    externalId: z.string().min(1).max(128).optional(),
    title: z.string().min(1, 'Title is required').max(160).optional(),
    name: z.string().min(1, 'Name is required').max(160).optional(),
    description: z.string().max(1000).optional(),
    slug: SlugSchema.optional(),
    category: GlobalCategorySchema.nullable().optional(),
    avatar: AvatarVariantsInputSchema.nullable().optional(),
    images: ImagesGalleryInputSchema.nullable().optional(),
    videos: VideosGallerySchema.nullable().optional(),
    status: AssetStatusSchema.default('active'),
    availability: GlobalAvailabilityInputSchema.nullable().optional(),
    price: GlobalPriceSchema.nullable().optional(),
    links: GlobalLinksSchema.nullable().optional(),
    rating: GlobalRatingSchema.nullable().optional(),
    tags: GlobalTagsSchema.nullable().optional(),
    featured: z.boolean().nullable().optional(),
    capacity: GlobalCapacitySchema.nullable().optional(),
    contact: GlobalContactSchema.nullable().optional(),
    openingHours: GlobalOpeningHoursSchema.nullable().optional(),
    schedule: GlobalScheduleSchema.nullable().optional(),
    owner: GlobalOwnerSchema.nullable().optional(),
    verified: z.boolean().nullable().optional(),
    location: LocationSchema,
    telemetry: TelemetrySchema.optional(),
    ttlSeconds: z.number().int().positive().max(31_536_000).optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    data: z.record(z.string(), z.unknown()).default({}),
  })
  .superRefine((val, ctx) => {
    if (!val.title && !val.name) {
      ctx.addIssue({
        code: 'custom',
        path: ['title'],
        message: 'Title (or name) is required',
      });
    }
  })
  .transform((val) => {
    const resolvedTitle = val.title ?? val.name!;
    return {
      ...val,
      title: resolvedTitle,
      name: resolvedTitle,
    };
  });
export type UpsertEntryInput = z.input<typeof UpsertEntrySchema>;
export type UpsertEntry = z.infer<typeof UpsertEntrySchema>;

export const UpdateEntrySchema = z
  .object({
    externalId: z.string().min(1).max(128).nullable().optional(),
    title: z.string().min(1).max(160).optional(),
    name: z.string().min(1).max(160).optional(),
    description: z.string().max(1000).nullable().optional(),
    slug: SlugSchema.optional(),
    category: GlobalCategorySchema.nullable().optional(),
    avatar: AvatarVariantsInputSchema.nullable().optional(),
    images: ImagesGalleryInputSchema.nullable().optional(),
    videos: VideosGallerySchema.nullable().optional(),
    status: AssetStatusSchema.optional(),
    availability: GlobalAvailabilityInputSchema.nullable().optional(),
    price: GlobalPriceSchema.nullable().optional(),
    links: GlobalLinksSchema.nullable().optional(),
    rating: GlobalRatingSchema.nullable().optional(),
    tags: GlobalTagsSchema.nullable().optional(),
    featured: z.boolean().nullable().optional(),
    capacity: GlobalCapacitySchema.nullable().optional(),
    contact: GlobalContactSchema.nullable().optional(),
    openingHours: GlobalOpeningHoursSchema.nullable().optional(),
    schedule: GlobalScheduleSchema.nullable().optional(),
    owner: GlobalOwnerSchema.nullable().optional(),
    verified: z.boolean().nullable().optional(),
    location: LocationSchema.optional(),
    ttlSeconds: z.number().int().positive().max(31_536_000).optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    data: z.record(z.string(), z.unknown()).optional(),
  })
  .transform((val) => {
    const resolvedTitle = val.title ?? val.name;
    return {
      ...val,
      ...(resolvedTitle !== undefined ? { title: resolvedTitle, name: resolvedTitle } : {}),
    };
  });
export type UpdateEntryInput = z.input<typeof UpdateEntrySchema>;
export type UpdateEntry = z.infer<typeof UpdateEntrySchema>;

/**
 * Hot-path lightweight geolocation update (.move) — skips custom schema re-validation.
 */
export const MoveLocationSchema = z.object({
  longitude: z.number().finite().min(-180).max(180),
  latitude: z.number().finite().min(-90).max(90),
  heading: z.number().finite().min(0).max(360).optional(),
  speedMps: z.number().finite().min(0).max(500).optional(),
  accuracyMeters: z.number().finite().min(0).max(50_000).optional(),
  recordedAt: z.string().datetime().optional(),
  ttlSeconds: z.number().int().positive().max(31_536_000).optional(),
});
export type MoveLocationInput = z.input<typeof MoveLocationSchema>;
export type MoveLocation = z.infer<typeof MoveLocationSchema>;

export const BatchMoveItemSchema = MoveLocationSchema.extend({
  id: z.string().min(1),
});
export type BatchMoveItem = z.infer<typeof BatchMoveItemSchema>;

export const BatchMoveLocationsSchema = z.object({
  moves: z.array(BatchMoveItemSchema).min(1).max(500),
});
export type BatchMoveLocationsInput = z.input<typeof BatchMoveLocationsSchema>;

export const AssetEntrySchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  assetType: SlugSchema,
  externalId: z.string().nullable(),
  title: z.string().optional(),
  name: z.string(),
  description: z.string().nullable(),
  slug: z.string(),
  category: GlobalCategorySchema.nullable().optional(),
  avatar: AvatarVariantsSchema.nullable().optional(),
  images: ImagesGallerySchema.nullable(),
  videos: VideosGallerySchema.optional(),
  status: AssetStatusSchema,
  areaStatus: AreaStatusSchema.default('unrestricted'),
  availability: GlobalAvailabilitySchema.nullable().optional(),
  price: GlobalPriceSchema.nullable().optional(),
  links: GlobalLinksSchema.nullable().optional(),
  rating: GlobalRatingSchema.nullable().optional(),
  tags: GlobalTagsSchema.nullable().optional(),
  featured: z.boolean().nullable().optional(),
  capacity: GlobalCapacitySchema.nullable().optional(),
  contact: GlobalContactSchema.nullable().optional(),
  openingHours: GlobalOpeningHoursSchema.nullable().optional(),
  schedule: GlobalScheduleSchema.nullable().optional(),
  owner: GlobalOwnerSchema.nullable().optional(),
  verified: z.boolean().nullable().optional(),
  location: LocationSchema,
  previousLocation: CoordinatesSchema.nullable().default(null),
  telemetry: TelemetrySchema.nullable(),
  expiresAt: z.string().datetime().nullable(),
  data: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type AssetEntry<TData extends Record<string, unknown> = Record<string, unknown>> = Omit<
  z.infer<typeof AssetEntrySchema>,
  'data'
> & {
  data: TData;
};

/**
 * Extracts optional non-coordinate location metadata (street, houseNumber, zipcode, city, region, country, floor, room, formatted).
 */
export function extractLocationMetadata(
  loc: Partial<Location> | null | undefined,
): Omit<Location, 'longitude' | 'latitude'> | null {
  if (!loc) return null;
  const meta: Omit<Location, 'longitude' | 'latitude'> = {};
  if (loc.formatted) meta.formatted = loc.formatted;
  if (loc.street) meta.street = loc.street;
  if (loc.houseNumber) meta.houseNumber = loc.houseNumber;
  if (loc.zipcode) meta.zipcode = loc.zipcode;
  if (loc.city) meta.city = loc.city;
  if (loc.region) meta.region = loc.region;
  if (loc.country) meta.country = loc.country;
  if (loc.floor) meta.floor = loc.floor;
  if (loc.room) meta.room = loc.room;
  return Object.keys(meta).length > 0 ? meta : null;
}

/**
 * Formats a concise human-readable address summary from a unified Location object.
 */
export function formatLocationSummary(loc: Partial<Location> | null | undefined): string {
  if (!loc) return '';
  if (loc.formatted) return loc.formatted;
  const streetPart = [loc.street, loc.houseNumber].filter(Boolean).join(' ');
  const indoorPart = [loc.floor ? `Fl ${loc.floor}` : null, loc.room ? `Rm ${loc.room}` : null]
    .filter(Boolean)
    .join(', ');
  const cityPart = [loc.city, loc.region, loc.zipcode, loc.country].filter(Boolean).join(', ');
  return [streetPart, indoorPart, cityPart].filter(Boolean).join(' · ');
}

/**
 * Helper to fetch the primary cover image URL (or avatar fallback) from an entry cleanly.
 */
export function getPrimaryImageUrl(
  entry: Pick<AssetEntry, 'images' | 'avatar'> | null | undefined,
  size: 'small' | 'medium' | 'large' | 'original' = 'medium',
): string | null {
  if (!entry) return null;
  const firstImg = Array.isArray(entry.images) ? entry.images[0] : null;
  if (firstImg) {
    return firstImg[size] ?? firstImg.medium ?? firstImg.small ?? firstImg.original ?? null;
  }
  if (entry.avatar) {
    return entry.avatar[size] ?? entry.avatar.medium ?? entry.avatar.small ?? entry.avatar.original ?? null;
  }
  return null;
}

/**
 * Validates entry global properties against the asset type's enabled/required global toggles.
 */
export function validateEntryGlobals(
  input: Partial<UpsertEntry> | Partial<UpdateEntry>,
  assetType: Pick<AssetType, 'globalProperties'>,
  options?: { partial?: boolean },
): { ok: true } | { ok: false; issues: Array<{ path: string; message: string }> } {
  const globals = normalizeGlobalProperties(assetType.globalProperties);
  const issues: Array<{ path: string; message: string }> = [];

  const optionalChecks: Array<{ key: GlobalPropertyKey; provided: boolean; value: unknown }> = [
    { key: 'category', provided: input.category !== undefined && input.category !== null, value: input.category },
    { key: 'availability', provided: input.availability !== undefined && input.availability !== null, value: input.availability },
    { key: 'price', provided: input.price !== undefined && input.price !== null, value: input.price },
    { key: 'links', provided: input.links !== undefined && input.links !== null, value: input.links },
    { key: 'avatar', provided: input.avatar !== undefined && input.avatar !== null, value: input.avatar },
    { key: 'images', provided: Array.isArray(input.images) && input.images.length > 0, value: input.images },
    { key: 'videos', provided: Array.isArray(input.videos) && input.videos.length > 0, value: input.videos },
    { key: 'rating', provided: input.rating !== undefined && input.rating !== null, value: input.rating },
    { key: 'tags', provided: Array.isArray(input.tags) && input.tags.length > 0, value: input.tags },
    { key: 'featured', provided: input.featured !== undefined && input.featured !== null, value: input.featured },
    { key: 'capacity', provided: input.capacity !== undefined && input.capacity !== null, value: input.capacity },
    { key: 'contact', provided: input.contact !== undefined && input.contact !== null, value: input.contact },
    { key: 'openingHours', provided: input.openingHours !== undefined && input.openingHours !== null, value: input.openingHours },
    { key: 'schedule', provided: input.schedule !== undefined && input.schedule !== null, value: input.schedule },
    { key: 'owner', provided: input.owner !== undefined && input.owner !== null, value: input.owner },
    { key: 'verified', provided: input.verified !== undefined && input.verified !== null, value: input.verified },
  ];

  for (const check of optionalChecks) {
    const cfg = globals[check.key];
    if (check.provided && !cfg.enabled) {
      issues.push({
        path: check.key,
        message: `Global property "${check.key}" is disabled on this asset. Enable it in the asset schema to store "${check.key}".`,
      });
    }
    if (!options?.partial && cfg.enabled && cfg.required && !check.provided) {
      issues.push({
        path: check.key,
        message: `Global property "${check.key}" is required for this asset.`,
      });
    }
  }

  if (!options?.partial && globals.description.enabled && globals.description.required && !input.description) {
    issues.push({
      path: 'description',
      message: 'Global property "description" is required for this asset.',
    });
  }

  return issues.length === 0 ? { ok: true } : { ok: false, issues };
}


function projectImageVariant(img: ImageVariants, mediaSize: MediaSizeOption): ImageVariants {
  if (mediaSize === 'all') return img;
  const chosen = img[mediaSize] ?? img.original;
  return {
    ...img,
    small: chosen,
    medium: chosen,
    large: chosen,
    original: chosen,
  };
}

function projectAvatarVariant(avatar: AvatarVariants, mediaSize: MediaSizeOption): AvatarVariants {
  if (mediaSize === 'all') return avatar;
  const chosen = avatar[mediaSize] ?? avatar.original;
  return {
    ...avatar,
    small: chosen,
    medium: chosen,
    large: chosen,
    original: chosen,
  };
}

/**
 * Projects an AssetEntry for a specific audience (`'public'` for Publishable keys / Client Tokens,
 * `'all'` for Secret server keys / Dashboard sessions), stripping all `visibility === 'secret'`
 * global and custom properties when `audience === 'public'` and optionally projecting media sizes.
 */
export function projectEntryForAudience<TData extends Record<string, unknown>>(
  entry: AssetEntry<TData>,
  assetType: Pick<AssetType, 'fields' | 'globalProperties'> | null | undefined,
  audience: 'public' | 'all',
  mediaSize: MediaSizeOption = 'all',
): AssetEntry<TData> {
  const globals = normalizeGlobalProperties(assetType?.globalProperties);
  const fields = assetType?.fields ?? [];

  const projected: Record<string, unknown> = {
    ...entry,
    title: entry.title ?? entry.name,
  };

  if (audience === 'public') {
    const secretDataKeys = new Set(
      fields.filter((f) => getFieldVisibility(f) === 'secret').map((f) => f.key),
    );
    if (secretDataKeys.size > 0) {
      const publicData: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(entry.data)) {
        if (!secretDataKeys.has(k)) publicData[k] = v;
      }
      projected.data = publicData;
    }

    const globalFieldMap: Array<{ globalKey: GlobalPropertyKey; entryKeys: string[] }> = [
      { globalKey: 'location', entryKeys: ['location'] },
      { globalKey: 'description', entryKeys: ['description'] },
      { globalKey: 'category', entryKeys: ['category'] },
      { globalKey: 'availability', entryKeys: ['availability'] },
      { globalKey: 'price', entryKeys: ['price'] },
      { globalKey: 'links', entryKeys: ['links'] },
      { globalKey: 'avatar', entryKeys: ['avatar'] },
      { globalKey: 'images', entryKeys: ['images'] },
      { globalKey: 'videos', entryKeys: ['videos'] },
      { globalKey: 'rating', entryKeys: ['rating'] },
      { globalKey: 'tags', entryKeys: ['tags'] },
      { globalKey: 'featured', entryKeys: ['featured'] },
      { globalKey: 'capacity', entryKeys: ['capacity'] },
      { globalKey: 'contact', entryKeys: ['contact'] },
      { globalKey: 'openingHours', entryKeys: ['openingHours'] },
      { globalKey: 'schedule', entryKeys: ['schedule'] },
      { globalKey: 'owner', entryKeys: ['owner'] },
      { globalKey: 'verified', entryKeys: ['verified'] },
    ];

    for (const item of globalFieldMap) {
      if (globals[item.globalKey]?.visibility === 'secret') {
        for (const ek of item.entryKeys) {
          delete projected[ek];
        }
      }
    }
  }

  if (mediaSize !== 'all') {
    if (Array.isArray(projected.images)) {
      projected.images = (projected.images as ImageVariants[]).map((img) =>
        projectImageVariant(img, mediaSize),
      );
    }
    if (projected.avatar && typeof projected.avatar === 'object') {
      projected.avatar = projectAvatarVariant(projected.avatar as AvatarVariants, mediaSize);
    }
  }

  return projected as AssetEntry<TData>;
}

export const SortDirectionSchema = z.enum(['asc', 'desc']);
export type SortDirection = z.infer<typeof SortDirectionSchema>;

export const SortPresetSchema = z.enum([
  'closest',
  'farthest',
  'newest',
  'oldest',
  'recently_updated',
  'name_asc',
  'name_desc',
  'price_asc',
  'price_desc',
  'rating_desc',
  'rating_asc',
  'featured',
]);
export type SortPreset = z.infer<typeof SortPresetSchema>;

export const SORT_FIELD_KEY_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)?$/;

export const SortRuleSchema = z.object({
  field: z.string().trim().min(1).max(64).regex(SORT_FIELD_KEY_REGEX, 'Invalid sort field name'),
  direction: SortDirectionSchema.default('asc'),
});
export type SortRuleInput = z.input<typeof SortRuleSchema>;
export type SortRule = z.infer<typeof SortRuleSchema>;

export const SortItemSchema = z.union([
  SortPresetSchema,
  z.string().trim().min(1).max(160),
  SortRuleSchema,
]);
export type SortItem = z.infer<typeof SortItemSchema>;

export const SortOptionSchema = z.union([
  SortItemSchema,
  z.array(SortItemSchema).min(1).max(4),
]);
export type SortOptionInput = z.input<typeof SortOptionSchema>;
export type SortOption = z.infer<typeof SortOptionSchema>;

export type TypedSortRule<TData extends Record<string, unknown>> = {
  field:
    | 'distance'
    | 'createdAt'
    | 'updatedAt'
    | 'lastMovedAt'
    | 'name'
    | 'title'
    | 'status'
    | 'areaStatus'
    | 'price'
    | 'price.amount'
    | 'rating'
    | 'rating.score'
    | 'rating.count'
    | 'featured'
    | 'verified'
    | 'capacity'
    | 'capacity.max'
    | 'availability'
    | 'category'
    | 'schedule.startsAt'
    | 'schedule.endsAt'
    | Extract<keyof TData, string>
    | (string & {});
  direction?: SortDirection;
};

export type TypedSortItem<TData extends Record<string, unknown>> =
  | SortPreset
  | TypedSortRule<TData>
  | (string & {});

export type TypedSortOption<TData extends Record<string, unknown>> =
  | TypedSortItem<TData>
  | TypedSortItem<TData>[];

export const NearbyOriginSchema = z.union([
  CoordinatesSchema,
  z.object({
    id: z.string().min(1),
    assetType: SlugSchema.optional(),
  }),
]);
export type NearbyOrigin = z.infer<typeof NearbyOriginSchema>;

export const NearbyQueryBaseSchema = z.object({
  longitude: z.number().finite().min(-180).max(180).optional(),
  latitude: z.number().finite().min(-90).max(90).optional(),
  near: NearbyOriginSchema.optional(),
  locationId: z.string().min(1).optional(),
  locationAssetType: SlugSchema.optional(),
  radiusMeters: z.number().finite().positive().max(20_000_000).default(5000),
  areaIds: z.array(z.string().min(1).max(128)).max(50).optional(),
  excludeSelf: z.boolean().default(true),
  q: z.string().trim().max(120).optional(),
  status: z.union([AssetStatusSchema, z.array(AssetStatusSchema).min(1)]).optional(),
  areaStatus: z.union([AreaStatusSchema, z.array(AreaStatusSchema).min(1)]).optional(),
  includeOutsideAreas: z.boolean().default(false),
  where: WhereFilterSchema.optional(),
  includeExpired: z.boolean().default(false),
  view: ResponseViewSchema.optional(),
  mediaSize: MediaSizeOptionSchema.default('all'),
  sort: SortOptionSchema.default('closest'),
  limit: z.number().int().min(1).max(200).default(25),
  offset: z.number().int().min(0).max(10_000).default(0),
});

export function refineNearbyOrigin(
  val: Pick<
    z.infer<typeof NearbyQueryBaseSchema>,
    'longitude' | 'latitude' | 'near' | 'locationId' | 'locationAssetType'
  >,
  ctx: z.RefinementCtx,
): void {
  const hasLon = val.longitude !== undefined;
  const hasLat = val.latitude !== undefined;
  const hasCoords = hasLon || hasLat;

  if (hasLon !== hasLat) {
    ctx.addIssue({
      code: 'custom',
      path: [hasLon ? 'latitude' : 'longitude'],
      message: 'Both "longitude" and "latitude" must be provided together',
    });
    return;
  }

  const hasNear = val.near !== undefined;
  const hasLocationId = val.locationId !== undefined;
  const originCount = Number(hasCoords) + Number(hasNear) + Number(hasLocationId);

  if (originCount === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['near'],
      message:
        'Specify an origin using "near" ({ longitude, latitude } or { id, assetType? }), "locationId", or "longitude" & "latitude"',
    });
  } else if (originCount > 1) {
    ctx.addIssue({
      code: 'custom',
      path: ['near'],
      message: 'Specify only one origin: "near", "locationId", or "longitude" & "latitude"',
    });
  }

  if (val.locationAssetType !== undefined && !hasLocationId) {
    ctx.addIssue({
      code: 'custom',
      path: ['locationAssetType'],
      message: '"locationAssetType" can only be used together with "locationId"',
    });
  }
}

export const NearbyQuerySchema = NearbyQueryBaseSchema.superRefine(refineNearbyOrigin);
export type NearbyQueryInput = z.input<typeof NearbyQuerySchema>;
export type NearbyQuery = z.infer<typeof NearbyQuerySchema>;

export const NearbyByEntryQuerySchema = NearbyQueryBaseSchema.omit({
  longitude: true,
  latitude: true,
  near: true,
  locationId: true,
  locationAssetType: true,
});
export type NearbyByEntryQueryInput = z.input<typeof NearbyByEntryQuerySchema>;
export type NearbyByEntryQuery = z.infer<typeof NearbyByEntryQuerySchema>;

export type ResolvedNearbyOriginRequest =
  | { kind: 'coords'; longitude: number; latitude: number }
  | { kind: 'location'; id: string; assetType: string };

/**
 * Extracts the normalized origin request (coordinates vs. anchor location id + assetType) from a validated NearbyQuery.
 */
export function extractNearbyOrigin(
  query: Pick<NearbyQuery, 'longitude' | 'latitude' | 'near' | 'locationId' | 'locationAssetType'>,
  defaultAssetType: string,
): ResolvedNearbyOriginRequest {
  if (query.near) {
    if ('id' in query.near) {
      return {
        kind: 'location',
        id: query.near.id,
        assetType: query.near.assetType ?? defaultAssetType,
      };
    }
    return {
      kind: 'coords',
      longitude: query.near.longitude,
      latitude: query.near.latitude,
    };
  }
  if (query.locationId) {
    return {
      kind: 'location',
      id: query.locationId,
      assetType: query.locationAssetType ?? defaultAssetType,
    };
  }
  return {
    kind: 'coords',
    longitude: query.longitude!,
    latitude: query.latitude!,
  };
}

export const ListEntriesQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: AssetStatusSchema.optional(),
  areaStatus: AreaStatusSchema.optional(),
  includeExpired: z.coerce.boolean().default(false),
  view: ResponseViewSchema.optional(),
  mediaSize: MediaSizeOptionSchema.default('all'),
  sort: SortOptionSchema.default('recently_updated'),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});
export type ListEntriesQuery = z.infer<typeof ListEntriesQuerySchema>;

export const NearbyResultItemSchema = z.object({
  distanceMeters: z.number().nonnegative(),
  entry: AssetEntrySchema,
});
export type NearbyResultItem<TData extends Record<string, unknown> = Record<string, unknown>> = {
  distanceMeters: number;
  entry: AssetEntry<TData>;
};

export const NearbyOriginInfoSchema = z.object({
  id: z.string(),
  externalId: z.string().nullable(),
  assetType: SlugSchema,
  name: z.string(),
});
export type NearbyOriginInfo = z.infer<typeof NearbyOriginInfoSchema>;

export const NearbyResponseSchema = z.object({
  items: z.array(NearbyResultItemSchema),
  total: z.number().int().nonnegative(),
  center: CoordinatesSchema,
  origin: NearbyOriginInfoSchema.optional(),
  radiusMeters: z.number().positive(),
  tookMs: z.number().nonnegative(),
  shardId: z.string(),
});
export type NearbyResponse<TData extends Record<string, unknown> = Record<string, unknown>> = {
  items: NearbyResultItem<TData>[];
  total: number;
  center: Coordinates;
  origin?: NearbyOriginInfo;
  radiusMeters: number;
  tookMs: number;
  shardId: string;
};

export const GeoJsonPointFeatureSchema = z.object({
  type: z.literal('Feature'),
  id: z.union([z.string(), z.number()]).optional(),
  geometry: z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number().finite().min(-180).max(180), z.number().finite().min(-90).max(90)]),
  }),
  properties: z.record(z.string(), z.unknown()).default({}),
});

export const GeoJsonFeatureCollectionSchema = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(GeoJsonPointFeatureSchema).min(1).max(500),
});
export type GeoJsonFeatureCollection = z.infer<typeof GeoJsonFeatureCollectionSchema>;

export const BulkUpsertSchema = z.union([
  z.object({
    entries: z.array(UpsertEntrySchema).min(1).max(500),
  }),
  GeoJsonFeatureCollectionSchema,
]);
export type BulkUpsertInput = z.input<typeof BulkUpsertSchema>;

export interface ResolvedFilterTarget {
  kind: 'custom' | 'global';
  type: 'string' | 'number' | 'boolean' | 'enum' | 'string_array' | 'date';
  filterable: boolean;
  visibility: 'public' | 'secret';
  globalKey?: GlobalPropertyKey;
  storage?: 'column' | 'globalData';
  columnName?: 'id' | 'externalId' | 'status' | 'areaStatus' | 'name' | 'description';
  jsonPath?: string[];
  field?: FieldDefinition;
}

/**
 * Resolves a filter key against system columns (`id`, `externalId`, `areaStatus`), enabled global properties, or custom schema fields.
 * Enabled global properties take precedence; disabled optional globals fall through to custom fields.
 */
export function resolveFilterTarget(
  key: string,
  fields: FieldDefinition[],
  globalProperties?: GlobalPropertiesConfig | null,
): ResolvedFilterTarget | null {
  if (key === 'id' || key === 'externalId') {
    return {
      kind: 'global',
      type: 'string',
      filterable: true,
      visibility: 'public',
      storage: 'column',
      columnName: key,
    };
  }

  if (key === 'areaStatus') {
    return {
      kind: 'global',
      type: 'enum',
      filterable: true,
      visibility: 'public',
      storage: 'column',
      columnName: 'areaStatus',
    };
  }

  const globals = normalizeGlobalProperties(globalProperties);
  const globalSpec = GLOBAL_FILTER_DESCRIPTORS[key];
  const field = fields.find((f) => f.key === key);

  if (globalSpec && globals[globalSpec.globalKey]?.enabled) {
    const cfg = globals[globalSpec.globalKey];
    return {
      kind: 'global',
      type: globalSpec.type,
      filterable: cfg.filterable,
      visibility: cfg.visibility,
      globalKey: globalSpec.globalKey,
      storage: globalSpec.storage,
      columnName: globalSpec.columnName,
      jsonPath: globalSpec.jsonPath,
    };
  }

  if (field) {
    return {
      kind: 'custom',
      type: field.type,
      filterable: field.filterable,
      visibility: getFieldVisibility(field),
      field,
    };
  }

  return null;
}

export function validateFiltersAgainstSchema(
  where: WhereFilter | undefined,
  fields: FieldDefinition[],
  globalProperties?: GlobalPropertiesConfig | null,
  audience: 'public' | 'all' = 'all',
): { ok: true } | { ok: false; issues: Array<{ path: string; message: string }> } {
  if (!where) return { ok: true };
  const issues: Array<{ path: string; message: string }> = [];

  for (const [key, clause] of Object.entries(where)) {
    const target = resolveFilterTarget(key, fields, globalProperties);
    if (!target) {
      issues.push({
        path: `where.${key}`,
        message: `Unknown or disabled property "${key}" in asset schema`,
      });
      continue;
    }
    if (!target.filterable) {
      issues.push({ path: `where.${key}`, message: `Property "${key}" is marked as non-filterable` });
      continue;
    }
    if (audience === 'public' && target.visibility === 'secret') {
      issues.push({
        path: `where.${key}`,
        message: `Property "${key}" is private and cannot be filtered with a publishable/public key`,
      });
      continue;
    }

    const hasRange =
      clause.gt !== undefined ||
      clause.gte !== undefined ||
      clause.lt !== undefined ||
      clause.lte !== undefined;

    if (hasRange && target.type !== 'number' && target.type !== 'date') {
      issues.push({
        path: `where.${key}`,
        message: `Range operators (gt/gte/lt/lte) are only valid on number or date fields (field is ${target.type})`,
      });
    }

    if (clause.contains !== undefined && target.type !== 'string' && target.type !== 'string_array') {
      issues.push({
        path: `where.${key}`,
        message: `"contains" operator is only valid on string or string_array fields (field is ${target.type})`,
      });
    }
  }

  return issues.length === 0 ? { ok: true } : { ok: false, issues };
}

const SORT_PRESET_MAP: Readonly<Record<string, SortRule[]>> = {
  closest: [{ field: 'distance', direction: 'asc' }],
  nearest: [{ field: 'distance', direction: 'asc' }],
  farthest: [{ field: 'distance', direction: 'desc' }],
  furthest: [{ field: 'distance', direction: 'desc' }],
  newest: [{ field: 'createdAt', direction: 'desc' }],
  oldest: [{ field: 'createdAt', direction: 'asc' }],
  recently_updated: [{ field: 'updatedAt', direction: 'desc' }],
  updated_desc: [{ field: 'updatedAt', direction: 'desc' }],
  updated_asc: [{ field: 'updatedAt', direction: 'asc' }],
  name_asc: [{ field: 'name', direction: 'asc' }],
  name_desc: [{ field: 'name', direction: 'desc' }],
  price_asc: [{ field: 'price', direction: 'asc' }],
  price_desc: [{ field: 'price', direction: 'desc' }],
  rating_desc: [{ field: 'rating', direction: 'desc' }],
  rating_asc: [{ field: 'rating', direction: 'asc' }],
  featured: [{ field: 'featured', direction: 'desc' }],
};

export interface ResolvedSortTarget {
  kind: 'distance' | 'system' | 'global' | 'custom';
  field: string;
  type: 'string' | 'number' | 'boolean' | 'enum' | 'date';
  visibility: 'public' | 'secret';
  storage?: 'column' | 'globalData';
  columnName?: 'id' | 'externalId' | 'createdAt' | 'updatedAt' | 'lastMovedAt' | 'status' | 'areaStatus' | 'name' | 'description';
  jsonPath?: string[];
}

export interface NormalizedSortRule {
  field: string;
  direction: SortDirection;
}

export function normalizeSortOption(
  sort: SortOptionInput | undefined,
  defaultRules: NormalizedSortRule[] = [{ field: 'distance', direction: 'asc' }],
): { ok: true; rules: NormalizedSortRule[] } | { ok: false; issues: Array<{ path: string; message: string }> } {
  if (sort === undefined || sort === null) {
    return { ok: true, rules: [...defaultRules] };
  }

  const rawItems = Array.isArray(sort) ? sort : [sort];
  if (rawItems.length === 0) {
    return { ok: true, rules: [...defaultRules] };
  }

  const rules: NormalizedSortRule[] = [];
  const issues: Array<{ path: string; message: string }> = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i]!;
    if (typeof item === 'string') {
      const tokens = item
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (tokens.length === 0) {
        issues.push({ path: 'sort', message: 'Sort expression cannot be empty' });
        continue;
      }
      for (const token of tokens) {
        const lower = token.toLowerCase();
        const preset = SORT_PRESET_MAP[lower];
        if (preset) {
          rules.push(...preset);
          continue;
        }

        let field = token;
        let direction: SortDirection = 'asc';
        if (token.startsWith('-')) {
          field = token.slice(1).trim();
          direction = 'desc';
        } else if (token.startsWith('+')) {
          field = token.slice(1).trim();
          direction = 'asc';
        } else if (token.includes(':')) {
          const parts = token.split(':');
          if (parts.length !== 2) {
            issues.push({
              path: 'sort',
              message: `Invalid sort token "${token}". Expected preset (e.g. "closest", "price_asc") or "field:asc|desc".`,
            });
            continue;
          }
          field = parts[0]!.trim();
          const dir = parts[1]!.trim().toLowerCase();
          if (dir !== 'asc' && dir !== 'desc') {
            issues.push({
              path: 'sort',
              message: `Invalid sort direction "${parts[1]}" in "${token}". Must be "asc" or "desc".`,
            });
            continue;
          }
          direction = dir;
        }

        if (field.toLowerCase() === 'closest' || field.toLowerCase() === 'nearest') {
          rules.push({ field: 'distance', direction });
          continue;
        }
        if (field.toLowerCase() === 'farthest' || field.toLowerCase() === 'furthest') {
          rules.push({ field: 'distance', direction: direction === 'asc' ? 'desc' : 'asc' });
          continue;
        }
        if (!SORT_FIELD_KEY_REGEX.test(field)) {
          issues.push({
            path: 'sort',
            message: `Invalid sort field "${field}". Use a preset like "closest" or a valid property key.`,
          });
          continue;
        }
        rules.push({ field, direction });
      }
    } else if (item && typeof item === 'object') {
      const parsed = SortRuleSchema.safeParse(item);
      if (!parsed.success) {
        issues.push({
          path: `sort.${i}`,
          message: parsed.error.issues[0]?.message ?? 'Invalid sort rule object',
        });
        continue;
      }
      const lowerField = parsed.data.field.toLowerCase();
      if (lowerField === 'closest' || lowerField === 'nearest') {
        rules.push({ field: 'distance', direction: parsed.data.direction });
      } else if (lowerField === 'farthest' || lowerField === 'furthest') {
        rules.push({ field: 'distance', direction: parsed.data.direction === 'asc' ? 'desc' : 'asc' });
      } else {
        rules.push({ field: parsed.data.field, direction: parsed.data.direction });
      }
    } else {
      issues.push({ path: `sort.${i}`, message: 'Invalid sort item' });
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  if (rules.length > 4) {
    return {
      ok: false,
      issues: [{ path: 'sort', message: 'At most 4 sort keys may be combined in a single query' }],
    };
  }
  return { ok: true, rules: rules.length > 0 ? rules : [...defaultRules] };
}

const CROSS_ASSET_PUBLIC_GLOBALS = new Set<string>([
  'status',
  'title',
  'name',
  'description',
  'category',
  'availability',
  'availability.available',
  'availability.state',
  'price',
  'price.amount',
  'price.currency',
  'price.unit',
  'rating',
  'rating.score',
  'rating.count',
  'featured',
  'verified',
  'capacity',
  'capacity.max',
  'capacity.current',
  'schedule.startsAt',
  'schedule.endsAt',
  'location.city',
  'location.region',
  'location.country',
  'location.zipcode',
]);

export function resolveSortTarget(
  field: string,
  fields: FieldDefinition[] | null,
  globalProperties?: GlobalPropertiesConfig | null,
  options?: { allowDistance?: boolean },
): ResolvedSortTarget | null {
  if (field === 'distance') {
    if (!options?.allowDistance) return null;
    return { kind: 'distance', field: 'distance', type: 'number', visibility: 'public' };
  }

  if (field === 'createdAt' || field === 'updatedAt' || field === 'lastMovedAt') {
    return {
      kind: 'system',
      field,
      type: 'date',
      visibility: 'public',
      storage: 'column',
      columnName: field,
    };
  }

  if (field === 'areaStatus') {
    return {
      kind: 'system',
      field: 'areaStatus',
      type: 'enum',
      visibility: 'public',
      storage: 'column',
      columnName: 'areaStatus',
    };
  }

  if (fields === null) {
    if (!CROSS_ASSET_PUBLIC_GLOBALS.has(field)) return null;
    const spec = GLOBAL_FILTER_DESCRIPTORS[field];
    if (!spec || spec.type === 'string_array') return null;
    return {
      kind: 'global',
      field,
      type: spec.type,
      visibility: 'public',
      storage: spec.storage,
      columnName: spec.columnName,
      jsonPath: spec.jsonPath,
    };
  }

  const target = resolveFilterTarget(field, fields, globalProperties);
  if (!target || target.type === 'string_array') return null;

  return {
    kind: target.kind,
    field,
    type: target.type,
    visibility: target.visibility,
    storage: target.storage,
    columnName: target.columnName,
    jsonPath: target.jsonPath,
  };
}

export function validateSortAgainstSchema(
  sort: SortOptionInput | undefined,
  fields: FieldDefinition[] | null,
  globalProperties?: GlobalPropertiesConfig | null,
  options?: {
    allowDistance?: boolean;
    audience?: 'public' | 'all';
    defaultRules?: NormalizedSortRule[];
  },
):
  | { ok: true; rules: Array<{ rule: NormalizedSortRule; target: ResolvedSortTarget }> }
  | { ok: false; issues: Array<{ path: string; message: string }> } {
  const allowDistance = options?.allowDistance ?? true;
  const audience = options?.audience ?? 'all';
  const defaultRules =
    options?.defaultRules ??
    (allowDistance
      ? [{ field: 'distance', direction: 'asc' as const }]
      : [{ field: 'updatedAt', direction: 'desc' as const }]);

  const normalized = normalizeSortOption(sort, defaultRules);
  if (!normalized.ok) return normalized;

  const resolved: Array<{ rule: NormalizedSortRule; target: ResolvedSortTarget }> = [];
  const issues: Array<{ path: string; message: string }> = [];

  for (const rule of normalized.rules) {
    if (rule.field === 'distance' && !allowDistance) {
      issues.push({
        path: 'sort',
        message: 'Sorting by distance ("closest"/"farthest") is only supported on spatial queries (/nearby, /in-area, /areas/:id/locations).',
      });
      continue;
    }

    const target = resolveSortTarget(rule.field, fields, globalProperties, { allowDistance });
    if (!target) {
      issues.push({
        path: 'sort',
        message:
          fields === null
            ? `Cannot sort by "${rule.field}" across mixed asset types. Pass "assetType" to sort by custom fields.`
            : `Unknown, disabled, or non-sortable property "${rule.field}" in asset schema`,
      });
      continue;
    }

    if (audience === 'public' && target.visibility === 'secret') {
      issues.push({
        path: 'sort',
        message: `Property "${rule.field}" is private and cannot be used for sorting with a publishable/public key`,
      });
      continue;
    }

    resolved.push({ rule, target });
  }

  return issues.length === 0 ? { ok: true, rules: resolved } : { ok: false, issues };
}

function extractSortValue(
  entry: AssetEntry,
  distanceMeters: number | undefined,
  target: ResolvedSortTarget,
): string | number | boolean | null {
  if (target.kind === 'distance') {
    return distanceMeters ?? null;
  }

  if (target.kind === 'system') {
    if (target.columnName === 'createdAt') return entry.createdAt ?? null;
    if (target.columnName === 'updatedAt') return entry.updatedAt ?? null;
    if (target.columnName === 'lastMovedAt') return entry.telemetry?.lastMovedAt ?? null;
    if (target.columnName === 'areaStatus') return entry.areaStatus ?? 'unrestricted';
    return null;
  }

  if (target.kind === 'custom') {
    const val = entry.data[target.field];
    return val === undefined || val === null ? null : (val as string | number | boolean);
  }

  if (target.storage === 'column' && target.columnName) {
    if (target.columnName === 'id') return entry.id ?? null;
    if (target.columnName === 'externalId') return entry.externalId ?? null;
    if (target.columnName === 'name') return entry.title ?? entry.name ?? null;
    if (target.columnName === 'status') return entry.status ?? null;
    if (target.columnName === 'description') return entry.description ?? null;
    return null;
  }

  if (target.jsonPath && target.jsonPath.length > 0) {
    const val = readNestedValue(entry, target.jsonPath);
    return val === undefined || val === null ? null : (val as string | number | boolean);
  }

  return null;
}

function compareSortValues(
  a: string | number | boolean | null,
  b: string | number | boolean | null,
  type: ResolvedSortTarget['type'],
  direction: SortDirection,
): number {
  const aMissing = a === null || a === undefined;
  const bMissing = b === null || b === undefined;
  // NULLS LAST regardless of asc/desc
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;

  let cmp = 0;
  if (type === 'number') {
    const na = Number(a);
    const nb = Number(b);
    const aInvalid = Number.isNaN(na);
    const bInvalid = Number.isNaN(nb);
    if (aInvalid && bInvalid) return 0;
    if (aInvalid) return 1;
    if (bInvalid) return -1;
    cmp = na - nb;
  } else if (type === 'date') {
    const ta = Date.parse(String(a));
    const tb = Date.parse(String(b));
    const aInvalid = Number.isNaN(ta);
    const bInvalid = Number.isNaN(tb);
    if (aInvalid && bInvalid) return 0;
    if (aInvalid) return 1;
    if (bInvalid) return -1;
    cmp = ta - tb;
  } else if (type === 'boolean') {
    cmp = Number(Boolean(a)) - Number(Boolean(b));
  } else {
    cmp = String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });
  }

  return direction === 'asc' ? cmp : -cmp;
}

/**
 * Pure TypeScript multi-key comparator mirroring Postgres `compileSortToSql` (including NULLS LAST
 * and deterministic tie-breakers).
 */
export function compareEntriesBySort(
  a: { entry: AssetEntry; distanceMeters?: number },
  b: { entry: AssetEntry; distanceMeters?: number },
  resolvedRules: Array<{ rule: NormalizedSortRule; target: ResolvedSortTarget }>,
  tieBreaker: 'distance' | 'updatedAt' = 'distance',
): number {
  for (const { rule, target } of resolvedRules) {
    const va = extractSortValue(a.entry, a.distanceMeters, target);
    const vb = extractSortValue(b.entry, b.distanceMeters, target);
    const cmp = compareSortValues(va, vb, target.type, rule.direction);
    if (cmp !== 0) return cmp;
  }

  if (tieBreaker === 'distance' && a.distanceMeters !== undefined && b.distanceMeters !== undefined) {
    const dCmp = a.distanceMeters - b.distanceMeters;
    if (dCmp !== 0) return dCmp;
  }

  const uCmp = b.entry.updatedAt.localeCompare(a.entry.updatedAt);
  if (uCmp !== 0) return uCmp;
  return a.entry.id.localeCompare(b.entry.id);
}

function readNestedValue(obj: unknown, path: string[]): unknown {
  let cur: unknown = obj;
  for (const seg of path) {
    if (!cur || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

function extractFilterValueFromEntry(
  entryOrData: Record<string, unknown>,
  key: string,
  target: ResolvedFilterTarget | null,
): unknown {
  const isEntryShape =
    'data' in entryOrData &&
    typeof entryOrData.data === 'object' &&
    entryOrData.data !== null &&
    'location' in entryOrData;

  if (!target) {
    return isEntryShape
      ? (entryOrData.data as Record<string, unknown>)[key]
      : entryOrData[key];
  }

  if (target.kind === 'custom') {
    const dataObj = isEntryShape ? (entryOrData.data as Record<string, unknown>) : entryOrData;
    return dataObj[key];
  }

  if (target.storage === 'column' && target.columnName) {
    if (target.columnName === 'name') {
      return entryOrData.title ?? entryOrData.name;
    }
    if (target.columnName === 'areaStatus') {
      return entryOrData.areaStatus ?? 'unrestricted';
    }
    return entryOrData[target.columnName];
  }

  if (target.jsonPath && target.jsonPath.length > 0) {
    return readNestedValue(entryOrData, target.jsonPath);
  }

  return undefined;
}

/**
 * Pure TypeScript filter evaluator matching our PostGIS JSONB SQL filter compiler 1:1.
 * Accepts either a plain `entry.data` object (legacy) or a full `AssetEntry` (global + custom filters).
 */
export function evaluateWhereFilter(
  entryOrData: Record<string, unknown>,
  where: WhereFilter | undefined,
  fields: FieldDefinition[],
  globalProperties?: GlobalPropertiesConfig | null,
): boolean {
  if (!where) return true;

  for (const [key, clause] of Object.entries(where)) {
    const target = resolveFilterTarget(key, fields, globalProperties);
    const val = extractFilterValueFromEntry(entryOrData, key, target);

    if (clause.exists !== undefined) {
      const exists = val !== undefined && val !== null;
      if (exists !== clause.exists) return false;
    }
    if (clause.eq !== undefined && val !== clause.eq) return false;
    if (clause.neq !== undefined && val === clause.neq) return false;

    if (clause.in !== undefined) {
      if (val === undefined || val === null || !clause.in.includes(val as FilterValue)) return false;
    }

    if (clause.nin !== undefined) {
      if (val !== undefined && val !== null && clause.nin.includes(val as FilterValue)) return false;
    }

    if (clause.contains !== undefined) {
      if (target?.type === 'string_array' || Array.isArray(val)) {
        if (!Array.isArray(val) || !val.some((item) => String(item).toLowerCase() === clause.contains!.toLowerCase())) {
          return false;
        }
      } else if (typeof val === 'string') {
        if (!val.toLowerCase().includes(clause.contains.toLowerCase())) return false;
      } else {
        return false;
      }
    }

    const toComparable = (v: unknown): number | null => {
      if (target?.type === 'date' && typeof v === 'string') {
        const ts = Date.parse(v);
        return Number.isNaN(ts) ? null : ts;
      }
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) return Number(v);
      return null;
    };

    if (clause.gt !== undefined || clause.gte !== undefined || clause.lt !== undefined || clause.lte !== undefined) {
      const numVal = toComparable(val);
      if (numVal === null) return false;
      if (clause.gt !== undefined) {
        const targetVal = toComparable(clause.gt);
        if (targetVal === null || !(numVal > targetVal)) return false;
      }
      if (clause.gte !== undefined) {
        const targetVal = toComparable(clause.gte);
        if (targetVal === null || !(numVal >= targetVal)) return false;
      }
      if (clause.lt !== undefined) {
        const targetVal = toComparable(clause.lt);
        if (targetVal === null || !(numVal < targetVal)) return false;
      }
      if (clause.lte !== undefined) {
        const targetVal = toComparable(clause.lte);
        if (targetVal === null || !(numVal <= targetVal)) return false;
      }
    }
  }

  return true;
}

export function isEntryExpired(entry: Pick<AssetEntry, 'expiresAt'>, nowMs = Date.now()): boolean {
  if (!entry.expiresAt) return false;
  const expiresMs = Date.parse(entry.expiresAt);
  return !Number.isNaN(expiresMs) && expiresMs <= nowMs;
}

export function matchesTextQuery(
  entry: Pick<AssetEntry, 'name' | 'title' | 'description' | 'slug' | 'location'>,
  q?: string,
): boolean {
  if (!q || q.trim() === '') return true;
  const needle = q.trim().toLowerCase();
  const loc = entry.location;
  return (
    entry.name.toLowerCase().includes(needle) ||
    (entry.title?.toLowerCase().includes(needle) ?? false) ||
    (entry.description?.toLowerCase().includes(needle) ?? false) ||
    entry.slug.toLowerCase().includes(needle) ||
    (loc?.city?.toLowerCase().includes(needle) ?? false) ||
    (loc?.street?.toLowerCase().includes(needle) ?? false) ||
    (loc?.formatted?.toLowerCase().includes(needle) ?? false)
  );
}

export function entriesToGeoJson(entries: AssetEntry[]): GeoJsonFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: entries.map((entry) => {
      const locationMeta = extractLocationMetadata(entry.location);
      return {
        type: 'Feature',
        id: entry.externalId ?? entry.id,
        geometry: {
          type: 'Point',
          coordinates: [entry.location.longitude, entry.location.latitude],
        },
        properties: {
          id: entry.id,
          externalId: entry.externalId,
          title: entry.title ?? entry.name,
          name: entry.name,
          description: entry.description,
          slug: entry.slug,
          status: entry.status,
          areaStatus: entry.areaStatus ?? 'unrestricted',
          ...(locationMeta ? { locationMeta } : {}),
          category: entry.category,
          availability: entry.availability,
          price: entry.price,
          links: entry.links,
          avatar: entry.avatar,
          images: entry.images,
          videos: entry.videos,
          rating: entry.rating,
          tags: entry.tags,
          featured: entry.featured,
          capacity: entry.capacity,
          contact: entry.contact,
          openingHours: entry.openingHours,
          schedule: entry.schedule,
          owner: entry.owner,
          verified: entry.verified,
          expiresAt: entry.expiresAt,
          data: entry.data,
        },
      };
    }),
  };
}

export function geoJsonToUpsertEntries(collection: GeoJsonFeatureCollection): UpsertEntryInput[] {
  return collection.features.map((feature, idx) => {
    const props = feature.properties ?? {};
    const name =
      typeof props.title === 'string' && props.title.trim()
        ? props.title
        : typeof props.name === 'string' && props.name.trim()
          ? props.name
          : `Location ${idx + 1}`;
    const reserved = new Set([
      'id',
      'externalId',
      'title',
      'name',
      'description',
      'slug',
      'status',
      'areaStatus',
      'locationMeta',
      'category',
      'availability',
      'price',
      'links',
      'avatar',
      'images',
      'videos',
      'rating',
      'tags',
      'featured',
      'capacity',
      'contact',
      'openingHours',
      'schedule',
      'owner',
      'verified',
      'expiresAt',
      'ttlSeconds',
      'data',
    ]);
    const customData: Record<string, unknown> =
      props.data && typeof props.data === 'object' && !Array.isArray(props.data)
        ? { ...(props.data as Record<string, unknown>) }
        : {};

    for (const [k, v] of Object.entries(props)) {
      if (!reserved.has(k)) {
        customData[k] = v;
      }
    }

    const locMeta =
      props.locationMeta && typeof props.locationMeta === 'object' && !Array.isArray(props.locationMeta)
        ? (props.locationMeta as Omit<Location, 'longitude' | 'latitude'>)
        : undefined;

    return {
      externalId:
        typeof props.externalId === 'string'
          ? props.externalId
          : feature.id !== undefined
            ? String(feature.id)
            : undefined,
      title: name,
      name,
      description: typeof props.description === 'string' ? props.description : undefined,
      slug: typeof props.slug === 'string' ? props.slug : slugify(name),
      status:
        props.status === 'active' || props.status === 'inactive' || props.status === 'draft' || props.status === 'archived'
          ? props.status
          : 'active',
      location: {
        ...(locMeta ?? {}),
        longitude: feature.geometry.coordinates[0],
        latitude: feature.geometry.coordinates[1],
      },
      expiresAt: typeof props.expiresAt === 'string' ? props.expiresAt : undefined,
      ttlSeconds: typeof props.ttlSeconds === 'number' ? props.ttlSeconds : undefined,
      data: customData,
    };
  });
}

export type { MediaVideoItem };
