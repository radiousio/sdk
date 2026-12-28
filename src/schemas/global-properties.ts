import { z } from 'zod';
import {
  AvatarVariantsInputSchema,
  AvatarVariantsSchema,
  ImageVariantsInputSchema,
  ImageVariantsSchema,
  MediaVideoItemSchema,
  type AvatarVariants,
  type ImageVariants,
  type MediaVideoItem,
} from './common.js';

export const PropertyVisibilitySchema = z.enum(['public', 'secret']);
export type PropertyVisibility = z.infer<typeof PropertyVisibilitySchema>;

/**
 * Broad, domain-agnostic global asset categories (deliberately general — e.g. `vehicle`
 * rather than `sedan`, `accommodation` rather than `3br_villa`).
 */
export const GLOBAL_ASSET_CATEGORIES = [
  // Mobility & Fleet
  'vehicle',
  'driver',
  'courier',
  'vessel',
  'aircraft',
  'micromobility',
  'transit',
  'charging_station',
  'fuel_station',
  'parking',
  'pickup_point',
  // Hospitality & Living
  'accommodation',
  'hotel',
  'vacation_rental',
  'residential',
  'real_estate',
  'campground',
  // Food & Beverage
  'restaurant',
  'cafe',
  'bar',
  'bakery',
  'food_truck',
  'grocery',
  // Work & Commerce
  'workspace',
  'office',
  'retail',
  'store',
  'service',
  'studio',
  'showroom',
  'salon',
  'bank',
  // Logistics & Infrastructure
  'warehouse',
  'depot',
  'hub',
  'locker',
  'port',
  'terminal',
  'factory',
  'equipment',
  'sensor',
  'infrastructure',
  // Health, Civic & Education
  'healthcare',
  'pharmacy',
  'education',
  'government',
  'emergency',
  'religious',
  // Culture, Leisure & Outdoors
  'venue',
  'event',
  'entertainment',
  'fitness',
  'sports',
  'park',
  'landmark',
  'attraction',
  'nature',
  // People & Organizations
  'person',
  'profile',
  'team',
  'community',
  'organization',
  // Fallback
  'other',
] as const;

export const GlobalCategorySchema = z.enum(GLOBAL_ASSET_CATEGORIES);
export type GlobalCategory = z.infer<typeof GlobalCategorySchema>;

export const GLOBAL_CATEGORY_GROUPS: ReadonlyArray<{
  label: string;
  items: readonly GlobalCategory[];
}> = [
  {
    label: 'Mobility & Fleet',
    items: [
      'vehicle',
      'driver',
      'courier',
      'vessel',
      'aircraft',
      'micromobility',
      'transit',
      'charging_station',
      'fuel_station',
      'parking',
      'pickup_point',
    ],
  },
  {
    label: 'Hospitality & Living',
    items: ['accommodation', 'hotel', 'vacation_rental', 'residential', 'real_estate', 'campground'],
  },
  {
    label: 'Food & Drink',
    items: ['restaurant', 'cafe', 'bar', 'bakery', 'food_truck', 'grocery'],
  },
  {
    label: 'Work & Commerce',
    items: ['workspace', 'office', 'retail', 'store', 'service', 'studio', 'showroom', 'salon', 'bank'],
  },
  {
    label: 'Logistics & Infrastructure',
    items: ['warehouse', 'depot', 'hub', 'locker', 'port', 'terminal', 'factory', 'equipment', 'sensor', 'infrastructure'],
  },
  {
    label: 'Health, Civic & Education',
    items: ['healthcare', 'pharmacy', 'education', 'government', 'emergency', 'religious'],
  },
  {
    label: 'Culture, Leisure & Outdoors',
    items: ['venue', 'event', 'entertainment', 'fitness', 'sports', 'park', 'landmark', 'attraction', 'nature'],
  },
  {
    label: 'People & Organizations',
    items: ['person', 'profile', 'team', 'community', 'organization', 'other'],
  },
];

export function formatCategoryLabel(category: string): string {
  return category
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export const GlobalPropertyKeySchema = z.enum([
  'title',
  'location',
  'description',
  'status',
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
  'ttl',
]);
export type GlobalPropertyKey = z.infer<typeof GlobalPropertyKeySchema>;

export const ALL_GLOBAL_PROPERTY_KEYS: readonly GlobalPropertyKey[] = [
  'title',
  'location',
  'description',
  'status',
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
  'ttl',
];

/**
 * Keys that are ALWAYS reserved system/core global keywords and can never be reused as custom field keys.
 */
export const ALWAYS_RESERVED_KEYS: ReadonlySet<string> = new Set([
  'id',
  'tenantId',
  'assetType',
  'externalId',
  'slug',
  'location',
  'previousLocation',
  'telemetry',
  'expiresAt',
  'ttlSeconds',
  'data',
  'createdAt',
  'updatedAt',
  'title',
  'name',
  'description',
  'status',
  'areaStatus',
  'availability',
  'price',
  'avatar',
  'images',
  'videos',
]);

/**
 * Optional toggleable globals that become reserved for an asset when toggled ON,
 * while remaining available for legacy custom fields when toggled OFF.
 */
export const OPTIONAL_GLOBAL_KEYS: ReadonlySet<GlobalPropertyKey> = new Set([
  'category',
  'links',
  'rating',
  'tags',
  'featured',
  'capacity',
  'contact',
  'openingHours',
  'schedule',
  'owner',
  'verified',
  'ttl',
]);

export const GlobalPropertySettingSchema = z.object({
  enabled: z.boolean().default(false),
  required: z.boolean().default(false),
  filterable: z.boolean().default(true),
  visibility: PropertyVisibilitySchema.default('public'),
});
export type GlobalPropertySetting = z.infer<typeof GlobalPropertySettingSchema>;
export type GlobalPropertySettingInput = z.input<typeof GlobalPropertySettingSchema>;

const GlobalPropertySettingOrBoolSchema = z.union([
  z.boolean(),
  GlobalPropertySettingSchema,
]);

export const GlobalPropertiesInputSchema = z.partialRecord(
  GlobalPropertyKeySchema,
  GlobalPropertySettingOrBoolSchema,
);
export type GlobalPropertiesInput = z.input<typeof GlobalPropertiesInputSchema>;

export type GlobalPropertiesConfig = Record<GlobalPropertyKey, GlobalPropertySetting>;

export const GlobalPropertiesConfigSchema = z.record(
  GlobalPropertyKeySchema,
  GlobalPropertySettingSchema,
) as z.ZodType<GlobalPropertiesConfig>;

export interface GlobalPropertyCatalogItem {
  key: GlobalPropertyKey;
  label: string;
  category: 'core' | 'media' | 'commerce' | 'discovery' | 'operations';
  valueType: string;
  description: string;
  defaultEnabled: boolean;
  defaultRequired: boolean;
  defaultFilterable: boolean;
  defaultVisibility: PropertyVisibility;
  alwaysEnabled?: boolean;
  filterKeys: string[];
  example: unknown;
}

export const GLOBAL_PROPERTIES_CATALOG: readonly GlobalPropertyCatalogItem[] = [
  {
    key: 'title',
    label: 'Title',
    category: 'core',
    valueType: 'string',
    description: 'Primary display title (also synced as `name` alias) for cards, map pins, and search.',
    defaultEnabled: true,
    defaultRequired: true,
    defaultFilterable: true,
    defaultVisibility: 'public',
    alwaysEnabled: true,
    filterKeys: ['title', 'name'],
    example: 'Cliffside Villa Canggu',
  },
  {
    key: 'location',
    label: 'Location',
    category: 'core',
    valueType: '{ longitude, latitude, street?, houseNumber?, zipcode?, city?, region?, country?, floor?, room?, formatted? }',
    description: 'Unified PostGIS spatial point, street address, and indoor floor/room details indexed for distance & area queries.',
    defaultEnabled: true,
    defaultRequired: true,
    defaultFilterable: true,
    defaultVisibility: 'public',
    alwaysEnabled: true,
    filterKeys: [
      'location.street',
      'location.houseNumber',
      'location.zipcode',
      'location.city',
      'location.region',
      'location.country',
      'location.floor',
      'location.room',
    ],
    example: {
      longitude: -122.4194,
      latitude: 37.7749,
      street: 'Valencia St',
      houseNumber: '742',
      zipcode: '94110',
      city: 'San Francisco',
      region: 'CA',
      country: 'US',
      floor: '2',
      room: 'Suite 204',
      formatted: '742 Valencia St, Floor 2, San Francisco, CA 94110',
    },
  },
  {
    key: 'description',
    label: 'Description',
    category: 'core',
    valueType: 'string',
    description: 'Summary copy indexed for hybrid text + geospatial search.',
    defaultEnabled: true,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['description'],
    example: 'Infinity pool villa 4 minutes from Echo Beach.',
  },
  {
    key: 'status',
    label: 'Status',
    category: 'core',
    valueType: 'active | inactive | draft | archived',
    description: 'Lifecycle state filterable on every nearby, area, and live query.',
    defaultEnabled: true,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['status'],
    example: 'active',
  },
  {
    key: 'category',
    label: 'Category',
    category: 'discovery',
    valueType: 'GlobalCategory (63 standard asset types)',
    description: 'Standard broad asset category (e.g. vehicle, accommodation, restaurant, workspace, warehouse, venue).',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['category'],
    example: 'vehicle',
  },
  {
    key: 'availability',
    label: 'Availability',
    category: 'operations',
    valueType: '{ available: boolean, state?, nextAvailableAt? }',
    description: 'Real-time availability for drivers, couriers, listings, offices, or match profiles.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['availability', 'availability.available', 'availability.state'],
    example: { available: true, state: 'available' },
  },
  {
    key: 'price',
    label: 'Price',
    category: 'commerce',
    valueType: '{ amount: number, currency: string, unit?, compareAtAmount? }',
    description: 'Structured pricing filterable by amount range, currency, and billing unit.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['price', 'price.amount', 'price.currency', 'price.unit'],
    example: { amount: 185, currency: 'USD', unit: 'night' },
  },
  {
    key: 'links',
    label: 'Links',
    category: 'commerce',
    valueType: '{ website?, bookingUrl?, url? }',
    description: 'Public website, booking link, menu, or deep link displayed on cards and map popovers.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: false,
    defaultVisibility: 'public',
    filterKeys: [],
    example: { website: 'https://example.com', bookingUrl: 'https://example.com/book' },
  },
  {
    key: 'avatar',
    label: 'Avatar',
    category: 'media',
    valueType: '{ original, large, medium, small }',
    description: 'Auto square-cropped profile photo with responsive resize variants delivered over our media CDN.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: false,
    defaultVisibility: 'public',
    filterKeys: [],
    example: { original: '...', large: '...-large.webp', medium: '...-medium.webp', small: '...-small.webp' },
  },
  {
    key: 'images',
    label: 'Images',
    category: 'media',
    valueType: 'Array<{ original, large, medium, small, alt? }>',
    description: 'Multi-image gallery auto-resized into 4 responsive WebP variants delivered over our media CDN.',
    defaultEnabled: true,
    defaultRequired: false,
    defaultFilterable: false,
    defaultVisibility: 'public',
    filterKeys: [],
    example: [{ original: '...', large: '...-large.webp', medium: '...-medium.webp', small: '...-small.webp' }],
  },
  {
    key: 'videos',
    label: 'Videos',
    category: 'media',
    valueType: 'Array<{ original, medium?, small?, poster?, durationSeconds? }>',
    description: 'Auto-resized video clips and poster thumbnails delivered over our media CDN.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: false,
    defaultVisibility: 'public',
    filterKeys: [],
    example: [{ original: '...', medium: '...-medium.mp4', small: '...-small.mp4', poster: '...-poster.webp' }],
  },
  {
    key: 'rating',
    label: 'Rating',
    category: 'discovery',
    valueType: '{ score: 0..5, count: number }',
    description: 'Star rating & review count filterable by minimum score or review volume.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['rating', 'rating.score', 'rating.count'],
    example: { score: 4.9, count: 142 },
  },
  {
    key: 'tags',
    label: 'Tags',
    category: 'discovery',
    valueType: 'string[]',
    description: 'Filterable global taxonomy tags (e.g. "ev", "wifi", "pet-friendly", "24h").',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['tags'],
    example: ['ev', 'wheelchair-accessible'],
  },
  {
    key: 'featured',
    label: 'Featured',
    category: 'discovery',
    valueType: 'boolean',
    description: 'Highlight or boost promoted pins, sponsored listings, and priority locations.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['featured'],
    example: true,
  },
  {
    key: 'capacity',
    label: 'Capacity',
    category: 'operations',
    valueType: '{ current?: number, max: number, unit? }',
    description: 'Guest limit, vehicle seats, available desks, or warehouse inventory slots.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['capacity', 'capacity.max', 'capacity.current'],
    example: { current: 2, max: 4, unit: 'seats' },
  },
  {
    key: 'contact',
    label: 'Contact',
    category: 'operations',
    valueType: '{ phone?, email?, website? }',
    description: 'Direct phone, email, or website — defaults to Private so publishable keys never expose PII.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: false,
    defaultVisibility: 'secret',
    filterKeys: [],
    example: { phone: '+1-415-555-0192', email: 'host@example.com' },
  },
  {
    key: 'openingHours',
    label: 'Opening Hours',
    category: 'operations',
    valueType: '{ timezone: string, periods: Array<{ day, open, close }> }',
    description: 'Structured weekly schedule for restaurants, warehouses, offices, and pickup points.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: false,
    defaultVisibility: 'public',
    filterKeys: [],
    example: { timezone: 'America/Los_Angeles', periods: [{ day: 1, open: '09:00', close: '21:00' }] },
  },
  {
    key: 'schedule',
    label: 'Schedule',
    category: 'operations',
    valueType: '{ startsAt: ISO-8601, endsAt?: ISO-8601, timezone? }',
    description: 'Active time window for events, pop-ups, flash deals, or delivery windows.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['schedule.startsAt', 'schedule.endsAt'],
    example: { startsAt: '2026-12-24T10:00:00.000Z', endsAt: '2026-12-24T18:00:00.000Z', timezone: 'UTC' },
  },
  {
    key: 'owner',
    label: 'Owner',
    category: 'operations',
    valueType: '{ id?, type?, name?, avatar? }',
    description: 'User, organization, workspace, team, or host linked to this location.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['owner.id', 'owner.type', 'owner.name'],
    example: { id: 'org_42', type: 'organization', name: 'Nomad Hospitality' },
  },
  {
    key: 'verified',
    label: 'Verified',
    category: 'discovery',
    valueType: 'boolean',
    description: 'Verified host, driver, merchant, or user profile badge.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: true,
    defaultVisibility: 'public',
    filterKeys: ['verified'],
    example: true,
  },
  {
    key: 'ttl',
    label: 'Ephemeral TTL',
    category: 'operations',
    valueType: 'ISO-8601 expiresAt / ttlSeconds',
    description: 'Automatic presence expiration for moving drivers, couriers, and live beacons.',
    defaultEnabled: false,
    defaultRequired: false,
    defaultFilterable: false,
    defaultVisibility: 'public',
    filterKeys: [],
    example: 300,
  },
];

export const GLOBAL_CATALOG_MAP: ReadonlyMap<GlobalPropertyKey, GlobalPropertyCatalogItem> = new Map(
  GLOBAL_PROPERTIES_CATALOG.map((item) => [item.key, item]),
);

export function createDefaultGlobalProperties(): GlobalPropertiesConfig {
  const out = {} as GlobalPropertiesConfig;
  for (const item of GLOBAL_PROPERTIES_CATALOG) {
    out[item.key] = {
      enabled: item.defaultEnabled,
      required: item.defaultRequired,
      filterable: item.defaultFilterable,
      visibility: item.defaultVisibility,
    };
  }
  return out;
}

export function normalizeGlobalProperties(
  input?: GlobalPropertiesInput | Partial<GlobalPropertiesConfig> | null,
  base?: GlobalPropertiesConfig,
): GlobalPropertiesConfig {
  const result = base
    ? (Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...v }])) as GlobalPropertiesConfig)
    : createDefaultGlobalProperties();

  if (!input) return result;

  for (const key of ALL_GLOBAL_PROPERTY_KEYS) {
    const raw = input[key];
    if (raw === undefined) continue;
    const cat = GLOBAL_CATALOG_MAP.get(key)!;
    if (typeof raw === 'boolean') {
      result[key] = {
        ...result[key],
        enabled: cat.alwaysEnabled ? true : raw,
        visibility: result[key]?.visibility ?? cat.defaultVisibility,
      };
    } else {
      result[key] = {
        enabled: cat.alwaysEnabled ? true : (raw.enabled ?? result[key].enabled),
        required: raw.required ?? result[key].required,
        filterable: raw.filterable ?? result[key].filterable,
        visibility: raw.visibility ?? result[key].visibility ?? cat.defaultVisibility,
      };
    }
  }

  // Always enforce core required globals enabled
  result.title.enabled = true;
  result.location.enabled = true;

  return result;
}

// --- Structured Global Property Value Schemas --------------------------------

export const AvailabilityStateSchema = z.enum(['available', 'busy', 'offline', 'booked', 'unavailable']);
export type AvailabilityState = z.infer<typeof AvailabilityStateSchema>;

export const GlobalAvailabilitySchema = z.object({
  available: z.boolean(),
  state: AvailabilityStateSchema.optional(),
  nextAvailableAt: z.string().datetime().nullable().optional(),
  note: z.string().max(240).optional(),
});
export type GlobalAvailability = z.infer<typeof GlobalAvailabilitySchema>;

export const GlobalAvailabilityInputSchema = z.union([
  z.boolean().transform((available): GlobalAvailability => ({
    available,
    state: available ? 'available' : 'unavailable',
  })),
  GlobalAvailabilitySchema.transform((val): GlobalAvailability => ({
    ...val,
    state: val.state ?? (val.available ? 'available' : 'unavailable'),
  })),
]);

export const PriceUnitSchema = z.enum([
  'flat',
  'hour',
  'night',
  'day',
  'week',
  'month',
  'km',
  'mile',
  'item',
  'minute',
]);
export type PriceUnit = z.infer<typeof PriceUnitSchema>;

export const GlobalPriceSchema = z.object({
  amount: z.number().finite().nonnegative('Price amount must be >= 0'),
  currency: z
    .string()
    .trim()
    .length(3, 'Currency must be a 3-letter ISO-4217 code (e.g. USD, EUR)')
    .transform((c) => c.toUpperCase())
    .default('USD'),
  unit: PriceUnitSchema.optional(),
  compareAtAmount: z.number().finite().nonnegative().optional(),
});
export type GlobalPrice = z.infer<typeof GlobalPriceSchema>;
export type GlobalPriceInput = z.input<typeof GlobalPriceSchema>;

export const GlobalLinksSchema = z.object({
  website: z.string().trim().url().max(512).optional(),
  bookingUrl: z.string().trim().url().max(512).optional(),
  url: z.string().trim().url().max(512).optional(),
});
export type GlobalLinks = z.infer<typeof GlobalLinksSchema>;

export const GlobalRatingSchema = z.object({
  score: z.number().finite().min(0).max(5),
  count: z.number().int().nonnegative().default(0),
});
export type GlobalRating = z.infer<typeof GlobalRatingSchema>;

export const GlobalCapacitySchema = z.object({
  current: z.number().finite().nonnegative().optional(),
  max: z.number().finite().positive(),
  unit: z.string().trim().min(1).max(40).optional(),
});
export type GlobalCapacity = z.infer<typeof GlobalCapacitySchema>;

export const GlobalContactSchema = z.object({
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email().max(254).optional(),
  website: z.string().trim().url().max(512).optional(),
});
export type GlobalContact = z.infer<typeof GlobalContactSchema>;

export const OpeningHoursPeriodSchema = z.object({
  day: z.number().int().min(0).max(6),
  open: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM 24-hour format'),
  close: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM 24-hour format'),
});
export type OpeningHoursPeriod = z.infer<typeof OpeningHoursPeriodSchema>;

export const GlobalOpeningHoursSchema = z.object({
  timezone: z.string().trim().min(1).max(64).default('UTC'),
  periods: z.array(OpeningHoursPeriodSchema).max(42),
});
export type GlobalOpeningHours = z.infer<typeof GlobalOpeningHoursSchema>;

export const GlobalScheduleSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().nullable().optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});
export type GlobalSchedule = z.infer<typeof GlobalScheduleSchema>;

export const GlobalOwnerTypeSchema = z.enum([
  'user',
  'organization',
  'workspace',
  'team',
  'other',
]);
export type GlobalOwnerType = z.infer<typeof GlobalOwnerTypeSchema>;

export const GlobalOwnerSchema = z
  .object({
    id: z.string().trim().min(1).max(128).optional(),
    type: GlobalOwnerTypeSchema.optional(),
    name: z.string().trim().min(1).max(160).optional(),
    avatar: z.string().trim().url().max(512).optional(),
  })
  .refine((v) => Boolean(v.id || v.name), {
    message: 'Owner must include at least an id or a name',
  });
export type GlobalOwner = z.infer<typeof GlobalOwnerSchema>;

export const GlobalTagsSchema = z.array(z.string().trim().min(1).max(64)).max(50);

/**
 * Normalizes `images` input accepting either a single ImageVariants object (legacy)
 * or an array of ImageVariants (gallery).
 */
export const ImagesGalleryInputSchema = z.union([
  z.array(ImageVariantsInputSchema).max(30),
  ImageVariantsInputSchema.transform((single): ImageVariants[] => [single]),
]);

export const ImagesGallerySchema = z.array(ImageVariantsSchema).max(30);
export const VideosGallerySchema = z.array(MediaVideoItemSchema).max(10);

export interface EntryGlobalValues {
  category?: GlobalCategory | null;
  availability?: GlobalAvailability | null;
  price?: GlobalPrice | null;
  links?: GlobalLinks | null;
  avatar?: AvatarVariants | null;
  videos?: MediaVideoItem[];
  rating?: GlobalRating | null;
  tags?: string[] | null;
  featured?: boolean | null;
  capacity?: GlobalCapacity | null;
  contact?: GlobalContact | null;
  openingHours?: GlobalOpeningHours | null;
  schedule?: GlobalSchedule | null;
  owner?: GlobalOwner | null;
  verified?: boolean | null;
}

export interface GlobalFilterDescriptor {
  globalKey: GlobalPropertyKey;
  /** 'column' means dedicated table column (status/name/description); 'globalData' means JSONB path in global_data */
  storage: 'column' | 'globalData';
  columnName?: 'status' | 'name' | 'description';
  jsonPath?: string[];
  type: 'string' | 'number' | 'boolean' | 'enum' | 'string_array' | 'date';
}

export const GLOBAL_FILTER_DESCRIPTORS: Readonly<Record<string, GlobalFilterDescriptor>> = {
  status: { globalKey: 'status', storage: 'column', columnName: 'status', type: 'enum' },
  title: { globalKey: 'title', storage: 'column', columnName: 'name', type: 'string' },
  name: { globalKey: 'title', storage: 'column', columnName: 'name', type: 'string' },
  description: { globalKey: 'description', storage: 'column', columnName: 'description', type: 'string' },
  'location.street': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'street'], type: 'string' },
  'location.houseNumber': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'houseNumber'], type: 'string' },
  'location.zipcode': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'zipcode'], type: 'string' },
  'location.city': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'city'], type: 'string' },
  'location.region': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'region'], type: 'string' },
  'location.country': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'country'], type: 'string' },
  'location.floor': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'floor'], type: 'string' },
  'location.room': { globalKey: 'location', storage: 'globalData', jsonPath: ['location', 'room'], type: 'string' },
  category: { globalKey: 'category', storage: 'globalData', jsonPath: ['category'], type: 'enum' },
  availability: { globalKey: 'availability', storage: 'globalData', jsonPath: ['availability', 'available'], type: 'boolean' },
  'availability.available': { globalKey: 'availability', storage: 'globalData', jsonPath: ['availability', 'available'], type: 'boolean' },
  'availability.state': { globalKey: 'availability', storage: 'globalData', jsonPath: ['availability', 'state'], type: 'enum' },
  price: { globalKey: 'price', storage: 'globalData', jsonPath: ['price', 'amount'], type: 'number' },
  'price.amount': { globalKey: 'price', storage: 'globalData', jsonPath: ['price', 'amount'], type: 'number' },
  'price.currency': { globalKey: 'price', storage: 'globalData', jsonPath: ['price', 'currency'], type: 'string' },
  'price.unit': { globalKey: 'price', storage: 'globalData', jsonPath: ['price', 'unit'], type: 'enum' },
  rating: { globalKey: 'rating', storage: 'globalData', jsonPath: ['rating', 'score'], type: 'number' },
  'rating.score': { globalKey: 'rating', storage: 'globalData', jsonPath: ['rating', 'score'], type: 'number' },
  'rating.count': { globalKey: 'rating', storage: 'globalData', jsonPath: ['rating', 'count'], type: 'number' },
  tags: { globalKey: 'tags', storage: 'globalData', jsonPath: ['tags'], type: 'string_array' },
  featured: { globalKey: 'featured', storage: 'globalData', jsonPath: ['featured'], type: 'boolean' },
  capacity: { globalKey: 'capacity', storage: 'globalData', jsonPath: ['capacity', 'max'], type: 'number' },
  'capacity.max': { globalKey: 'capacity', storage: 'globalData', jsonPath: ['capacity', 'max'], type: 'number' },
  'capacity.current': { globalKey: 'capacity', storage: 'globalData', jsonPath: ['capacity', 'current'], type: 'number' },
  'schedule.startsAt': { globalKey: 'schedule', storage: 'globalData', jsonPath: ['schedule', 'startsAt'], type: 'date' },
  'schedule.endsAt': { globalKey: 'schedule', storage: 'globalData', jsonPath: ['schedule', 'endsAt'], type: 'date' },
  'owner.id': { globalKey: 'owner', storage: 'globalData', jsonPath: ['owner', 'id'], type: 'string' },
  'owner.type': { globalKey: 'owner', storage: 'globalData', jsonPath: ['owner', 'type'], type: 'enum' },
  'owner.name': { globalKey: 'owner', storage: 'globalData', jsonPath: ['owner', 'name'], type: 'string' },
  verified: { globalKey: 'verified', storage: 'globalData', jsonPath: ['verified'], type: 'boolean' },
};

export { AvatarVariantsInputSchema, AvatarVariantsSchema };
