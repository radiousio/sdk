import { z } from 'zod';

export const PlanIdSchema = z.enum(['free', 'starter', 'pro', 'scale']);
export type PlanId = z.infer<typeof PlanIdSchema>;

export const DatabaseIsolationSchema = z.enum(['shared_pool', 'dedicated']);
export type DatabaseIsolation = z.infer<typeof DatabaseIsolationSchema>;

export const ShardLifecycleStatusSchema = z.enum([
  'active',
  'provisioning',
  'pending_deletion',
  'deleted',
]);
export type ShardLifecycleStatus = z.infer<typeof ShardLifecycleStatusSchema>;

export const SupportedRegionIdSchema = z.enum([
  'aws-us-east-1',
  'aws-eu-central-1',
  'aws-ap-southeast-1',
]);
export type SupportedRegionId = z.infer<typeof SupportedRegionIdSchema>;

export const DEFAULT_REGION_ID: SupportedRegionId = 'aws-us-east-1';

/**
 * Formats an internal cloud region identifier for customer-facing display
 * by removing provider prefixes like "aws-" (e.g. "aws-us-east-1" -> "us-east-1").
 */
export function formatRegionSlug(raw?: string | null): string {
  if (!raw) return 'us-east-1';
  return raw.trim().replace(/^aws-/i, '');
}

export function normalizeRegionId(raw?: string | null): SupportedRegionId | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (v === 'aws-us-east-1' || v === 'us-east-1' || v === 'us-east' || v === 'us' || v === 'enam') {
    return 'aws-us-east-1';
  }
  if (v === 'aws-eu-central-1' || v === 'eu-central-1' || v === 'eu-central' || v === 'eu' || v === 'weur') {
    return 'aws-eu-central-1';
  }
  if (
    v === 'aws-ap-southeast-1' ||
    v === 'ap-southeast-1' ||
    v === 'ap-southeast' ||
    v === 'ap' ||
    v === 'apac' ||
    v === 'apac-se' ||
    v === 'sg'
  ) {
    return 'aws-ap-southeast-1';
  }
  return null;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  priceMonthlyUsd: number;
  isolation: DatabaseIsolation;
  isolationLabel: string;
  maxEntries: number;
  maxApiCallsPerMonth: number;
  maxConcurrentWs: number;
  maxAssetTypes: number;
  maxZones: number;
  maxWebhooks: number;
  imageResizeEnabled: boolean;
  realtimeStreaming: boolean;
  highlighted?: boolean;
  features: string[];
}

export const PLAN_CONFIG: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: 'Launch an MVP, directory, or AI agent with no card.',
    priceMonthlyUsd: 0,
    isolation: 'shared_pool',
    isolationLabel: 'Shared Database',
    maxEntries: 500,
    maxApiCallsPerMonth: 10_000,
    maxConcurrentWs: 10,
    maxAssetTypes: 5,
    maxZones: 5,
    maxWebhooks: 3,
    imageResizeEnabled: true,
    realtimeStreaming: true,
    features: [
      '500 locations',
      '10,000 API calls / mo',
      '5 operating areas',
      'Shared database',
      'Dashboard, SDK & MCP',
      '10 live WebSockets',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    tagline: 'Built for early-stage startups launching city-by-city.',
    priceMonthlyUsd: 19,
    isolation: 'shared_pool',
    isolationLabel: 'Shared Database',
    maxEntries: 10_000,
    maxApiCallsPerMonth: 100_000,
    maxConcurrentWs: 50,
    maxAssetTypes: 15,
    maxZones: 25,
    maxWebhooks: 10,
    imageResizeEnabled: true,
    realtimeStreaming: true,
    features: [
      '10,000 locations',
      '100,000 API calls / mo',
      '25 operating areas',
      'Shared database',
      'Public & secret keys',
      '50 live WebSockets',
      'GeoJSON import & export',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'Dedicated database for growing fleets and marketplaces.',
    priceMonthlyUsd: 69,
    isolation: 'dedicated',
    isolationLabel: 'Dedicated Database',
    maxEntries: 100_000,
    maxApiCallsPerMonth: 500_000,
    maxConcurrentWs: 250,
    maxAssetTypes: 50,
    maxZones: 150,
    maxWebhooks: 30,
    imageResizeEnabled: true,
    realtimeStreaming: true,
    highlighted: true,
    features: [
      '100,000 locations',
      '500,000 API calls / mo',
      '150 operating areas',
      'Dedicated database',
      '250 live WebSockets',
      'Priority support & media CDN',
    ],
  },
  scale: {
    id: 'scale',
    name: 'Scale',
    tagline: 'High-throughput fleets and multi-region networks.',
    priceMonthlyUsd: 199,
    isolation: 'dedicated',
    isolationLabel: 'Dedicated Database',
    maxEntries: 1_000_000,
    maxApiCallsPerMonth: 2_500_000,
    maxConcurrentWs: 2_500,
    maxAssetTypes: 200,
    maxZones: 1_000,
    maxWebhooks: 100,
    imageResizeEnabled: true,
    realtimeStreaming: true,
    features: [
      '1,000,000 locations',
      '2,500,000 API calls / mo',
      '1,000 operating areas',
      'Dedicated high-compute DB',
      '2,500 live WebSockets',
      'Dedicated onboarding & SLA',
    ],
  },
};

export const PLAN_LIST: PlanDefinition[] = [
  PLAN_CONFIG.free,
  PLAN_CONFIG.starter,
  PLAN_CONFIG.pro,
  PLAN_CONFIG.scale,
];

export function getPlanLimits(plan: PlanId): PlanDefinition {
  return PLAN_CONFIG[plan];
}

export function getQuotaStatus(used: number, limit: number): {
  ratio: number;
  percent: number;
  remaining: number;
  state: 'ok' | 'warning' | 'exceeded';
} {
  const safeLimit = Math.max(1, limit);
  const ratio = used / safeLimit;
  const percent = Math.min(100, Math.round(ratio * 100));
  const remaining = Math.max(0, limit - used);
  const state = used >= limit ? 'exceeded' : ratio >= 0.8 ? 'warning' : 'ok';
  return { ratio, percent, remaining, state };
}
