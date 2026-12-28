import { z } from 'zod';
import { SlugSchema } from './common.js';
import { AssetEntrySchema, WhereFilterSchema } from './entry.js';
import { ZoneSchema } from './zone.js';

export const WebhookEventTypeSchema = z.enum([
  'entry.created',
  'entry.updated',
  'entry.deleted',
  'entry.expired',
  'entry.moved',
  'zone.entered',
  'zone.exited',
  'area.entered',
  'area.exited',
]);
export type WebhookEventType = z.infer<typeof WebhookEventTypeSchema>;

export const ALL_WEBHOOK_EVENTS: WebhookEventType[] = [
  'zone.entered',
  'zone.exited',
  'area.entered',
  'area.exited',
  'entry.created',
  'entry.updated',
  'entry.deleted',
  'entry.expired',
  'entry.moved',
];

export const WebhookTriggerModeSchema = z.enum(['match', 'enter_match']);
export type WebhookTriggerMode = z.infer<typeof WebhookTriggerModeSchema>;

const WebhookUrlSchema = z
  .string()
  .trim()
  .min(1, 'Destination URL is required')
  .max(2048)
  .refine(
    (val) => /^https?:\/\/.+/i.test(val) || /^dev:\/\/[a-z0-9._/-]+$/i.test(val),
    'URL must start with https://, http://, or dev://inbox (for local dev inspection)',
  );

export const CreateWebhookSchema = z.object({
  name: z.string().min(1, 'Webhook name is required').max(120),
  url: WebhookUrlSchema,
  events: z.array(WebhookEventTypeSchema).min(1, 'Select at least one event'),
  assetTypes: z.array(SlugSchema).nullable().optional(),
  areaIds: z.array(z.string().min(1)).nullable().optional(),
  zoneIds: z.array(z.string().min(1)).nullable().optional(),
  where: WhereFilterSchema.nullable().optional(),
  triggerMode: WebhookTriggerModeSchema.default('match'),
  moveMinDistanceMeters: z.number().finite().min(0).max(50_000).default(100),
  moveMinIntervalSeconds: z.number().int().min(0).max(3600).default(30),
  includeSecretFields: z.boolean().default(false),
  active: z.boolean().default(true),
});
export type CreateWebhookInput = z.input<typeof CreateWebhookSchema>;
export type CreateWebhook = z.infer<typeof CreateWebhookSchema>;

export const UpdateWebhookSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  url: WebhookUrlSchema.optional(),
  events: z.array(WebhookEventTypeSchema).min(1).optional(),
  assetTypes: z.array(SlugSchema).nullable().optional(),
  areaIds: z.array(z.string().min(1)).nullable().optional(),
  zoneIds: z.array(z.string().min(1)).nullable().optional(),
  where: WhereFilterSchema.nullable().optional(),
  triggerMode: WebhookTriggerModeSchema.optional(),
  moveMinDistanceMeters: z.number().finite().min(0).max(50_000).optional(),
  moveMinIntervalSeconds: z.number().int().min(0).max(3600).optional(),
  includeSecretFields: z.boolean().optional(),
  active: z.boolean().optional(),
});
export type UpdateWebhookInput = z.input<typeof UpdateWebhookSchema>;
export type UpdateWebhook = z.infer<typeof UpdateWebhookSchema>;

export const WebhookEndpointSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  url: z.string(),
  secretPrefix: z.string(),
  events: z.array(WebhookEventTypeSchema),
  assetTypes: z.array(SlugSchema).nullable(),
  areaIds: z.array(z.string()).nullable().optional(),
  zoneIds: z.array(z.string()).nullable(),
  where: WhereFilterSchema.nullable(),
  triggerMode: WebhookTriggerModeSchema,
  moveMinDistanceMeters: z.number().nonnegative(),
  moveMinIntervalSeconds: z.number().int().nonnegative(),
  includeSecretFields: z.boolean().optional(),
  active: z.boolean(),
  lastTriggeredAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WebhookEndpoint = z.infer<typeof WebhookEndpointSchema>;

export const CreatedWebhookResponseSchema = z.object({
  webhook: WebhookEndpointSchema,
  signingSecret: z.string(),
});
export type CreatedWebhookResponse = z.infer<typeof CreatedWebhookResponseSchema>;

export const WebhookDeliveryStatusSchema = z.enum(['delivered', 'failed', 'simulated']);
export type WebhookDeliveryStatus = z.infer<typeof WebhookDeliveryStatusSchema>;

export const WebhookEventPayloadSchema = z.object({
  id: z.string(),
  type: WebhookEventTypeSchema,
  occurredAt: z.string().datetime(),
  tenantId: z.string(),
  assetType: SlugSchema,
  entryId: z.string(),
  entry: AssetEntrySchema.optional(),
  previousEntry: AssetEntrySchema.optional(),
  zone: ZoneSchema.optional(),
  area: ZoneSchema.optional(),
  reason: z.string().optional(),
  distanceMovedMeters: z.number().nonnegative().optional(),
  isTest: z.boolean().optional(),
});
export type WebhookEventPayload = z.infer<typeof WebhookEventPayloadSchema>;

export const WebhookDeliverySchema = z.object({
  id: z.string(),
  webhookId: z.string(),
  webhookName: z.string(),
  tenantId: z.string(),
  eventId: z.string(),
  eventType: WebhookEventTypeSchema,
  assetType: SlugSchema,
  entryId: z.string(),
  zoneId: z.string().nullable(),
  url: z.string(),
  status: WebhookDeliveryStatusSchema,
  httpStatus: z.number().int().nullable(),
  durationMs: z.number().nonnegative(),
  attempts: z.number().int().positive(),
  error: z.string().nullable(),
  requestSignature: z.string(),
  payload: WebhookEventPayloadSchema,
  createdAt: z.string().datetime(),
});
export type WebhookDelivery = z.infer<typeof WebhookDeliverySchema>;

export const TestWebhookInputSchema = z.object({
  eventType: WebhookEventTypeSchema.optional(),
});
export type TestWebhookInput = z.input<typeof TestWebhookInputSchema>;
