import { z } from 'zod';
import {
  DatabaseIsolationSchema,
  PlanIdSchema,
  ShardLifecycleStatusSchema,
  SupportedRegionIdSchema,
} from '../plan-config.js';
import { SlugSchema } from './common.js';
import { GlobalOwnerTypeSchema } from './global-properties.js';

export const ApiKeyScopeSchema = z.enum(['read', 'write', 'move', 'admin']);
export type ApiKeyScope = z.infer<typeof ApiKeyScopeSchema>;

export const ApiKeyTypeSchema = z.enum(['secret', 'publishable']);
export type ApiKeyType = z.infer<typeof ApiKeyTypeSchema>;

/**
 * Short-lived browser/mobile-safe scoped client tokens minted by customer backends.
 */
export const MintClientTokenSchema = z
  .object({
    scopes: z.array(z.enum(['read', 'write', 'move'])).min(1),
    assetTypes: z.array(SlugSchema).min(1).max(20).optional(),
    entryId: z.string().min(1).max(128).optional(),
    ownerId: z.string().trim().min(1).max(128).optional(),
    ownerType: GlobalOwnerTypeSchema.optional(),
    maxEntriesPerOwner: z.number().int().min(1).max(10_000).optional(),
    expiresInSeconds: z.number().int().min(30).max(86_400).default(3600),
    label: z.string().max(80).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.scopes.includes('move') && !val.entryId && !val.ownerId) {
      ctx.addIssue({
        code: 'custom',
        path: ['entryId'],
        message:
          'Client tokens with "move" scope must lock to a specific entryId or ownerId so devices cannot spoof other entities',
      });
    }
    if (val.scopes.includes('write') && !val.ownerId && !val.entryId) {
      ctx.addIssue({
        code: 'custom',
        path: ['ownerId'],
        message:
          'Client tokens with "write" scope must lock to a specific ownerId or entryId so end-users can only manage their own assets',
      });
    }
    if (val.maxEntriesPerOwner !== undefined && !val.ownerId) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxEntriesPerOwner'],
        message: '"maxEntriesPerOwner" requires "ownerId" to be specified on the client token',
      });
    }
  });
export type MintClientTokenInput = z.input<typeof MintClientTokenSchema>;
export type MintClientToken = z.infer<typeof MintClientTokenSchema>;

export const ClientTokenResponseSchema = z.object({
  token: z.string(),
  scopes: z.array(z.enum(['read', 'write', 'move'])),
  assetTypes: z.array(SlugSchema).nullable(),
  entryId: z.string().nullable(),
  ownerId: z.string().nullable(),
  ownerType: GlobalOwnerTypeSchema.nullable(),
  maxEntriesPerOwner: z.number().int().nullable().optional(),
  expiresAt: z.string().datetime(),
});
export type ClientTokenResponse = z.infer<typeof ClientTokenResponseSchema>;

export const DatabaseShardInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: DatabaseIsolationSchema,
  region: z.string(),
  maxTenants: z.number().int().positive(),
  currentTenants: z.number().int().nonnegative(),
  acceptingNewTenants: z.boolean(),
  isHealthy: z.boolean(),
  lifecycleStatus: ShardLifecycleStatusSchema.optional(),
  ownerTenantId: z.string().nullable().optional(),
  decommissionAt: z.string().datetime().nullable().optional(),
});
export type DatabaseShardInfo = z.infer<typeof DatabaseShardInfoSchema>;

export const UsageSnapshotSchema = z.object({
  yearMonth: z.string(),
  entriesUsed: z.number().int().nonnegative(),
  entriesLimit: z.number().int().positive(),
  apiCallsUsed: z.number().int().nonnegative(),
  apiCallsLimit: z.number().int().positive(),
  assetTypesUsed: z.number().int().nonnegative(),
  assetTypesLimit: z.number().int().positive(),
  zonesUsed: z.number().int().nonnegative().optional(),
  zonesLimit: z.number().int().positive().optional(),
  webhooksUsed: z.number().int().nonnegative().optional(),
  webhooksLimit: z.number().int().positive().optional(),
  activeWsConnections: z.number().int().nonnegative(),
  maxWsConnections: z.number().int().positive(),
});
export type UsageSnapshot = z.infer<typeof UsageSnapshotSchema>;

export interface PublicTenantAccount {
  id: string;
  name: string;
  workspaceSlug?: string;
  email: string;
  plan: z.infer<typeof PlanIdSchema>;
  preferredRegion?: z.infer<typeof SupportedRegionIdSchema>;
  shard: DatabaseShardInfo;
  usage: UsageSnapshot;
  createdAt: string;
}
