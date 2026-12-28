import { z } from 'zod';
import {
  OutsideAreaPolicySchema,
  SlugSchema,
  type OutsideAreaPolicy,
} from './common.js';
import {
  ALWAYS_RESERVED_KEYS,
  createDefaultGlobalProperties,
  GLOBAL_PROPERTIES_CATALOG,
  GlobalPropertiesConfigSchema,
  GlobalPropertiesInputSchema,
  normalizeGlobalProperties,
  OPTIONAL_GLOBAL_KEYS,
  PropertyVisibilitySchema,
  type GlobalPropertiesConfig,
  type GlobalPropertyKey,
  type PropertyVisibility,
} from './global-properties.js';

export const FieldTypeSchema = z.enum([
  'string',
  'number',
  'boolean',
  'enum',
  'string_array',
  'date',
]);
export type FieldType = z.infer<typeof FieldTypeSchema>;

export const FieldKeySchema = z
  .string()
  .min(1, 'Field key is required')
  .max(48, 'Field key must be at most 48 characters')
  .regex(/^[a-z][a-zA-Z0-9_]*$/, 'Field key must start with a lowercase letter and use camelCase or snake_case');

export const FieldDefinitionSchema = z
  .object({
    key: FieldKeySchema,
    label: z.string().min(1).max(80),
    type: FieldTypeSchema,
    description: z.string().max(240).optional(),
    required: z.boolean().default(false),
    filterable: z.boolean().default(true),
    visibility: PropertyVisibilitySchema.optional(),
    sharedPropertyId: z.string().min(1).max(128).nullable().optional(),
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
    options: z.array(z.string().min(1).max(80)).max(100).optional(),
    defaultValue: z.unknown().optional(),
  })
  .superRefine((field, ctx) => {
    if (field.type === 'enum' && (!field.options || field.options.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Enum fields must specify at least one option',
      });
    }
    if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
      ctx.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'max must be greater than or equal to min',
      });
    }
  });
export type FieldDefinition = z.infer<typeof FieldDefinitionSchema>;
export type FieldDefinitionInput = z.input<typeof FieldDefinitionSchema>;

export const TableColumnsSchema = z.array(z.string().min(1).max(64)).max(30).nullable().optional();

/**
 * Workspace-level reusable Shared Custom Property that can be attached across multiple assets
 * while letting each asset override `required`, `filterable`, `visibility`, and `tableColumns`.
 */
export const SharedPropertySchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  key: FieldKeySchema,
  label: z.string().min(1).max(80),
  type: FieldTypeSchema,
  description: z.string().max(240).nullable().optional(),
  defaultRequired: z.boolean().default(false),
  defaultFilterable: z.boolean().default(true),
  defaultVisibility: PropertyVisibilitySchema.default('public'),
  min: z.number().finite().nullable().optional(),
  max: z.number().finite().nullable().optional(),
  options: z.array(z.string().min(1).max(80)).max(100).nullable().optional(),
  defaultValue: z.unknown().optional(),
  attachedAssetSlugs: z.array(SlugSchema).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type SharedProperty = z.infer<typeof SharedPropertySchema>;

export const CreateSharedPropertySchema = z
  .object({
    key: FieldKeySchema,
    label: z.string().min(1, 'Label is required').max(80),
    type: FieldTypeSchema,
    description: z.string().max(240).nullable().optional(),
    defaultRequired: z.boolean().default(false),
    defaultFilterable: z.boolean().default(true),
    defaultVisibility: PropertyVisibilitySchema.default('public'),
    min: z.number().finite().nullable().optional(),
    max: z.number().finite().nullable().optional(),
    options: z.array(z.string().min(1).max(80)).max(100).nullable().optional(),
    defaultValue: z.unknown().optional(),
    attachToAssetSlugs: z.array(SlugSchema).max(50).optional(),
  })
  .superRefine((prop, ctx) => {
    if (ALWAYS_RESERVED_KEYS.has(prop.key)) {
      ctx.addIssue({
        code: 'custom',
        path: ['key'],
        message: `"${prop.key}" is a reserved global keyword and cannot be used as a shared custom property`,
      });
    }
    if (prop.type === 'enum' && (!prop.options || prop.options.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Enum properties must specify at least one option',
      });
    }
    if (
      prop.min !== undefined &&
      prop.min !== null &&
      prop.max !== undefined &&
      prop.max !== null &&
      prop.min > prop.max
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'max must be greater than or equal to min',
      });
    }
  });
export type CreateSharedPropertyInput = z.input<typeof CreateSharedPropertySchema>;
export type CreateSharedProperty = z.infer<typeof CreateSharedPropertySchema>;

export const UpdateSharedPropertySchema = z
  .object({
    label: z.string().min(1).max(80).optional(),
    type: FieldTypeSchema.optional(),
    description: z.string().max(240).nullable().optional(),
    defaultRequired: z.boolean().optional(),
    defaultFilterable: z.boolean().optional(),
    defaultVisibility: PropertyVisibilitySchema.optional(),
    min: z.number().finite().nullable().optional(),
    max: z.number().finite().nullable().optional(),
    options: z.array(z.string().min(1).max(80)).max(100).nullable().optional(),
    defaultValue: z.unknown().optional(),
    attachToAssetSlugs: z.array(SlugSchema).max(50).optional(),
  })
  .superRefine((prop, ctx) => {
    if (prop.type === 'enum' && prop.options !== undefined && (!prop.options || prop.options.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Enum properties must specify at least one option',
      });
    }
    if (
      prop.min !== undefined &&
      prop.min !== null &&
      prop.max !== undefined &&
      prop.max !== null &&
      prop.min > prop.max
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'max must be greater than or equal to min',
      });
    }
  });
export type UpdateSharedPropertyInput = z.input<typeof UpdateSharedPropertySchema>;
export type UpdateSharedProperty = z.infer<typeof UpdateSharedPropertySchema>;

export function getFieldVisibility(field: Pick<FieldDefinition, 'visibility'>): PropertyVisibility {
  return field.visibility ?? 'public';
}

export function normalizeFields(fields: FieldDefinition[]): FieldDefinition[] {
  return fields.map((f) => ({
    ...f,
    visibility: f.visibility ?? 'public',
  }));
}

function validateFieldsAndGlobals(
  fields: FieldDefinition[],
  globals: GlobalPropertiesConfig,
  ctx: z.RefinementCtx,
): void {
  const seen = new Set<string>();
  for (let i = 0; i < fields.length; i += 1) {
    const f = fields[i];
    if (!f) continue;
    if (seen.has(f.key)) {
      ctx.addIssue({
        code: 'custom',
        path: ['fields', i, 'key'],
        message: `Duplicate field key "${f.key}"`,
      });
    }
    seen.add(f.key);

    if (ALWAYS_RESERVED_KEYS.has(f.key)) {
      ctx.addIssue({
        code: 'custom',
        path: ['fields', i, 'key'],
        message: `"${f.key}" is a reserved global keyword. Toggle it in Global Properties instead of defining a custom field.`,
      });
    } else if (
      OPTIONAL_GLOBAL_KEYS.has(f.key as GlobalPropertyKey) &&
      globals[f.key as GlobalPropertyKey]?.enabled
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['fields', i, 'key'],
        message: `"${f.key}" is already enabled as a global property on this asset. Disable the global property or pick a different custom field key.`,
      });
    }
  }
}

/**
 * Reconciles explicit `outsideAreaPolicy` with the legacy boolean `allowMoveOutsideOperatingAreas`.
 */
export function resolveOutsideAreaPolicy(input: {
  outsideAreaPolicy?: OutsideAreaPolicy | null;
  allowMoveOutsideOperatingAreas?: boolean | null;
}): OutsideAreaPolicy {
  if (input.outsideAreaPolicy) return input.outsideAreaPolicy;
  return input.allowMoveOutsideOperatingAreas ? 'allow_updates' : 'reject';
}

export const CreateAssetTypeSchema = z
  .object({
    slug: SlugSchema,
    name: z.string().min(1, 'Name is required').max(80),
    description: z.string().max(400).optional(),
    defaultTtlSeconds: z.number().int().positive().max(31_536_000).nullable().optional(),
    globalProperties: GlobalPropertiesInputSchema.optional(),
    tableColumns: TableColumnsSchema,
    allowedAreaIds: z.array(z.string().min(1).max(128)).max(50).nullable().optional(),
    outsideAreaPolicy: OutsideAreaPolicySchema.optional(),
    allowMoveOutsideOperatingAreas: z.boolean().default(false),
    fields: z
      .array(FieldDefinitionSchema)
      .max(50, 'Maximum 50 custom fields per asset type')
      .default([]),
  })
  .superRefine((val, ctx) => {
    const normalizedGlobals = normalizeGlobalProperties(val.globalProperties);
    validateFieldsAndGlobals(val.fields, normalizedGlobals, ctx);
  });
export type CreateAssetTypeInput = z.input<typeof CreateAssetTypeSchema>;
export type CreateAssetType = z.infer<typeof CreateAssetTypeSchema>;

export const UpdateAssetTypeSchema = z
  .object({
    name: z.string().min(1).max(80).optional(),
    description: z.string().max(400).nullable().optional(),
    defaultTtlSeconds: z.number().int().positive().max(31_536_000).nullable().optional(),
    globalProperties: GlobalPropertiesInputSchema.optional(),
    tableColumns: TableColumnsSchema,
    allowedAreaIds: z.array(z.string().min(1).max(128)).max(50).nullable().optional(),
    outsideAreaPolicy: OutsideAreaPolicySchema.optional(),
    allowMoveOutsideOperatingAreas: z.boolean().optional(),
    fields: z.array(FieldDefinitionSchema).max(50).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.fields) {
      const normalizedGlobals = normalizeGlobalProperties(val.globalProperties);
      validateFieldsAndGlobals(val.fields, normalizedGlobals, ctx);
    }
  });
export type UpdateAssetTypeInput = z.input<typeof UpdateAssetTypeSchema>;
export type UpdateAssetType = z.infer<typeof UpdateAssetTypeSchema>;

export const AssetTypeSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  slug: SlugSchema,
  name: z.string(),
  description: z.string().nullable(),
  defaultTtlSeconds: z.number().int().positive().nullable(),
  globalProperties: GlobalPropertiesConfigSchema.optional(),
  tableColumns: z.array(z.string()).nullable().optional(),
  allowedAreaIds: z.array(z.string()).nullable().optional(),
  outsideAreaPolicy: OutsideAreaPolicySchema.optional(),
  allowMoveOutsideOperatingAreas: z.boolean().optional(),
  fields: z.array(FieldDefinitionSchema),
  entryCount: z.number().int().nonnegative().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type AssetType = z.infer<typeof AssetTypeSchema>;

export const BUILTIN_ASSET_FIELDS = [
  { key: 'id', type: 'string (uuid)', description: 'System-generated unique location identifier' },
  { key: 'externalId', type: 'string?', description: 'Your own database primary key for joining private records' },
  { key: 'title / name', type: 'string (global)', description: 'Display title for cards, pins, and hybrid text+geo search' },
  {
    key: 'location',
    type: '{ longitude, latitude, street?, houseNumber?, zipcode?, city?, region?, country?, floor?, room?, formatted? } (global)',
    description: 'Unified WGS-84 PostGIS spatial point, street address, and indoor floor/room metadata',
  },
  { key: 'description', type: 'string? (global)', description: 'Summary indexed for hybrid text+geo search' },
  { key: 'slug', type: 'string', description: 'URL-friendly unique slug within this asset type' },
  { key: 'status', type: 'active | inactive | draft | archived (global)', description: 'Owner-managed lifecycle status (nearby/area search defaults to active)' },
  { key: 'areaStatus', type: 'inside | outside | unrestricted (system)', description: 'Read-only operating-area eligibility; outside entries are hidden from nearby/area search by default' },
  { key: 'category', type: 'GlobalCategory (global)', description: 'Broad standardized asset category (e.g. vehicle, accommodation, restaurant, workspace)' },
  { key: 'availability', type: '{ available, state?, nextAvailableAt? } (global)', description: 'Toggleable availability state for fleets, stays, and services' },
  { key: 'price', type: '{ amount, currency, unit?, compareAtAmount? } (global)', description: 'Toggleable structured price filterable by min/max & currency' },
  { key: 'links', type: '{ website?, bookingUrl?, url? } (global)', description: 'Public action URLs (website, booking, menu, deep links)' },
  { key: 'avatar', type: '{ original, large, medium, small }? (global)', description: 'Toggleable square smart-cropped avatar delivered over our media CDN' },
  { key: 'images', type: 'Array<{ original, large, medium, small }> (global)', description: 'Toggleable multi-image gallery auto-resized into 4 WebP variants' },
  { key: 'videos', type: 'Array<{ original, medium?, small?, poster? }> (global)', description: 'Toggleable auto-resized videos & poster thumbnails delivered over our media CDN' },
  {
    key: 'rating / tags / featured / capacity / contact / openingHours / schedule / owner / verified',
    type: 'toggleable globals',
    description: 'Optional domain-ready reserved globals toggled per asset with public/private visibility',
  },
  { key: 'previousLocation', type: '{ longitude, latitude } | null', description: 'Prior coordinate preserved on .move() for direction & smooth animation' },
  { key: 'telemetry', type: '{ heading, speedMps, accuracyMeters, lastMovedAt, previousMovedAt, headingSource }?', description: 'Motion metadata updated by .move() — heading & speedMps auto-derived when omitted' },
  { key: 'expiresAt', type: 'ISO-8601?', description: 'Optional ephemeral TTL expiration timestamp' },
  { key: 'createdAt / updatedAt', type: 'ISO-8601', description: 'Automatic audit timestamps' },
] as const;

/**
 * Compiles a customer-defined AssetType field list into a strict runtime Zod v4 validator.
 */
export function compileAssetDataSchema(
  fields: FieldDefinition[],
  options?: { partial?: boolean },
): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    let validator: z.ZodTypeAny;

    switch (field.type) {
      case 'string': {
        let s = z.string();
        if (field.min !== undefined) s = s.min(field.min, `${field.label} must be at least ${field.min} characters`);
        if (field.max !== undefined) s = s.max(field.max, `${field.label} must be at most ${field.max} characters`);
        validator = s;
        break;
      }
      case 'number': {
        let n = z.number().finite(`${field.label} must be a finite number`);
        if (field.min !== undefined) n = n.min(field.min, `${field.label} must be >= ${field.min}`);
        if (field.max !== undefined) n = n.max(field.max, `${field.label} must be <= ${field.max}`);
        validator = n;
        break;
      }
      case 'boolean': {
        validator = z.boolean();
        break;
      }
      case 'enum': {
        const opts = field.options ?? [];
        if (opts.length > 0) {
          validator = z.enum(opts as [string, ...string[]]);
        } else {
          validator = z.string();
        }
        break;
      }
      case 'string_array': {
        let arr = z.array(z.string().min(1).max(100));
        if (field.min !== undefined) arr = arr.min(field.min);
        if (field.max !== undefined) arr = arr.max(field.max);
        validator = arr;
        break;
      }
      case 'date': {
        validator = z.string().refine(
          (val) => !Number.isNaN(Date.parse(val)),
          `${field.label} must be a valid ISO-8601 date string`,
        );
        break;
      }
    }

    if (options?.partial || !field.required) {
      validator = validator.optional();
    }

    shape[field.key] = validator;
  }

  return z.strictObject(shape);
}

function keyToHumanLabel(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export interface ZodToFieldsOptions {
  secretFields?: string[];
  nonFilterableFields?: string[];
  labels?: Record<string, string>;
}

interface JsonSchemaProperty {
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  items?: JsonSchemaProperty;
  description?: string;
  default?: unknown;
  visibility?: PropertyVisibility;
  filterable?: boolean;
  label?: string;
  anyOf?: JsonSchemaProperty[];
  oneOf?: JsonSchemaProperty[];
}

/**
 * Converts a Zod v4 z.object(...) schema into Radious FieldDefinition[] so customers & AI agents
 * can author validation schemas directly in TypeScript with Zod (including .meta({ visibility: 'secret' })).
 */
export function zodObjectToFields(
  schema: z.ZodObject<z.ZodRawShape>,
  options: ZodToFieldsOptions = {},
): FieldDefinition[] {
  const jsonSchema = z.toJSONSchema(schema, { unrepresentable: 'any' }) as {
    properties?: Record<string, JsonSchemaProperty>;
    required?: string[];
  };

  const properties = jsonSchema.properties ?? {};
  const requiredSet = new Set(jsonSchema.required ?? []);
  const secretSet = new Set(options.secretFields ?? []);
  const nonFilterableSet = new Set(options.nonFilterableFields ?? []);

  const fields: FieldDefinition[] = [];

  for (const [key, rawProp] of Object.entries(properties)) {
    const prop =
      rawProp.anyOf?.find((p) => p.type !== 'null') ??
      rawProp.oneOf?.find((p) => p.type !== 'null') ??
      rawProp;

    let type: FieldType = 'string';
    let min: number | undefined;
    let max: number | undefined;
    let enumOptions: string[] | undefined;

    if (Array.isArray(prop.enum) && prop.enum.length > 0 && prop.enum.every((v) => typeof v === 'string')) {
      type = 'enum';
      enumOptions = prop.enum as string[];
    } else if (prop.type === 'number' || prop.type === 'integer') {
      type = 'number';
      min = prop.minimum;
      max = prop.maximum;
    } else if (prop.type === 'boolean') {
      type = 'boolean';
    } else if (prop.type === 'array') {
      type = 'string_array';
      min = prop.minItems;
      max = prop.maxItems;
    } else if (prop.type === 'string' && (prop.format === 'date-time' || prop.format === 'date')) {
      type = 'date';
    } else {
      type = 'string';
      min = prop.minLength;
      max = prop.maxLength;
    }

    const visibility: PropertyVisibility =
      secretSet.has(key) || prop.visibility === 'secret' ? 'secret' : 'public';
    const filterable =
      nonFilterableSet.has(key) || prop.filterable === false ? false : true;

    fields.push({
      key,
      label: options.labels?.[key] ?? prop.label ?? keyToHumanLabel(key),
      type,
      ...(prop.description ? { description: prop.description } : {}),
      required: requiredSet.has(key),
      filterable,
      visibility,
      ...(min !== undefined ? { min } : {}),
      ...(max !== undefined ? { max } : {}),
      ...(enumOptions ? { options: enumOptions } : {}),
      ...(prop.default !== undefined ? { defaultValue: prop.default } : {}),
    });
  }

  return fields;
}

/**
 * Generates a copy-pasteable TypeScript interface for an AssetType's custom `data` object,
 * separating Public (Publishable key) and Full (Secret key) views when secret fields are defined.
 */
export function generateTypeScriptInterface(
  assetType: Pick<AssetType, 'slug' | 'name' | 'fields' | 'globalProperties'>,
): string {
  const pascalName = assetType.slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

  const renderField = (field: FieldDefinition) => {
    let tsType = 'unknown';
    switch (field.type) {
      case 'string':
      case 'date':
        tsType = 'string';
        break;
      case 'number':
        tsType = 'number';
        break;
      case 'boolean':
        tsType = 'boolean';
        break;
      case 'string_array':
        tsType = 'string[]';
        break;
      case 'enum':
        tsType = (field.options ?? []).map((opt) => JSON.stringify(opt)).join(' | ') || 'string';
        break;
    }
    const optionalMark = field.required ? '' : '?';
    const visTag = getFieldVisibility(field) === 'secret' ? ' [PRIVATE - secret server keys only]' : '';
    const doc = field.description || visTag ? `  /** ${(field.description ?? '').trim()}${visTag} */\n` : '';
    return `${doc}  ${field.key}${optionalMark}: ${tsType};`;
  };

  if (assetType.fields.length === 0) {
    return `export interface ${pascalName}Data {\n  // Add custom fields in your asset schema\n}`;
  }

  const allLines = assetType.fields.map(renderField);
  const secretFields = assetType.fields.filter((f) => getFieldVisibility(f) === 'secret');
  const publicFields = assetType.fields.filter((f) => getFieldVisibility(f) === 'public');

  if (secretFields.length === 0) {
    return `export interface ${pascalName}Data {\n${allLines.join('\n')}\n}`;
  }

  const publicLines =
    publicFields.length > 0
      ? publicFields.map(renderField).join('\n')
      : '  // No public custom fields';

  return [
    `/** Returned to publishable/frontend keys (rad_pk_...) */`,
    `export interface ${pascalName}PublicData {\n${publicLines}\n}`,
    ``,
    `/** Returned to secret/backend keys (rad_sk_...) */`,
    `export interface ${pascalName}Data {\n${allLines.join('\n')}\n}`,
  ].join('\n');
}

/**
 * Generates copy-pasteable Zod v4 schema-as-code for defining/syncing an asset from a repo.
 */
export function generateZodSchemaCode(
  assetType: Pick<AssetType, 'slug' | 'name' | 'description' | 'fields' | 'globalProperties'>,
): string {
  const pascalName = assetType.slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

  const globals = normalizeGlobalProperties(assetType.globalProperties);
  const enabledGlobalsEntries = GLOBAL_PROPERTIES_CATALOG.filter((c) => globals[c.key]?.enabled).map((c) => {
    const s = globals[c.key]!;
    if (s.visibility === 'secret' || s.required || !s.filterable) {
      return `    ${c.key}: { enabled: true, required: ${s.required}, filterable: ${s.filterable}, visibility: '${s.visibility}' },`;
    }
    return `    ${c.key}: true,`;
  });

  const fieldLines = assetType.fields.map((f) => {
    let expr = 'z.string()';
    switch (f.type) {
      case 'string':
        expr = 'z.string()';
        if (f.min !== undefined) expr += `.min(${f.min})`;
        if (f.max !== undefined) expr += `.max(${f.max})`;
        break;
      case 'number':
        expr = 'z.number()';
        if (f.min !== undefined) expr += `.min(${f.min})`;
        if (f.max !== undefined) expr += `.max(${f.max})`;
        break;
      case 'boolean':
        expr = 'z.boolean()';
        break;
      case 'enum':
        expr = `z.enum([${(f.options ?? ['option1']).map((o) => JSON.stringify(o)).join(', ')}])`;
        break;
      case 'string_array':
        expr = 'z.array(z.string())';
        if (f.min !== undefined) expr += `.min(${f.min})`;
        if (f.max !== undefined) expr += `.max(${f.max})`;
        break;
      case 'date':
        expr = 'z.iso.datetime()';
        break;
    }
    if (!f.required) expr += '.optional()';
    if (f.description) expr += `.describe(${JSON.stringify(f.description)})`;
    return `  ${f.key}: ${expr},`;
  });

  const secretFields = assetType.fields
    .filter((f) => getFieldVisibility(f) === 'secret')
    .map((f) => JSON.stringify(f.key));

  return `import { z } from 'zod';
import { RadiousClient } from '@radious.io/sdk';

export const ${pascalName}Schema = z.object({
${fieldLines.length > 0 ? fieldLines.join('\n') : '  // Define custom properties here'}
});

const radious = new RadiousClient({ apiKey: process.env.RADIOUS_API_KEY! });

await radious.assets.syncFromZod({
  slug: ${JSON.stringify(assetType.slug)},
  name: ${JSON.stringify(assetType.name)},
  globalProperties: {
${enabledGlobalsEntries.join('\n')}
  },
  schema: ${pascalName}Schema,${secretFields.length > 0 ? `\n  secretFields: [${secretFields.join(', ')}],` : ''}
});`;
}

export { createDefaultGlobalProperties, normalizeGlobalProperties };
