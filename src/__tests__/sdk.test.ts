import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  createPublishableClient,
  defineAssetSchema,
  RadiousApiError,
  RadiousClient,
} from '../index.js';

describe('radious SDK', () => {
  it('sends typed findNearby and move requests with Bearer API key headers', async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/v1/assets/drivers/nearby')) {
        return new Response(
          JSON.stringify({
            items: [],
            total: 0,
            center: { longitude: -122.4194, latitude: 37.7749 },
            radiusMeters: 3000,
            tookMs: 1.2,
            shardId: 'pool-us-east-1',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/v1/assets/drivers/entries/drv_01/location')) {
        return new Response(
          JSON.stringify({
            entry: {
              id: 'drv_01',
              location: { longitude: -122.41, latitude: 37.78 },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({ code: 'QUOTA_CALLS_EXCEEDED', message: 'Limit hit', statusCode: 429 }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const client = new RadiousClient({
      apiKey: 'rad_live_test_123',
      baseUrl: 'https://api.radious.test',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const drivers = client.collection<{ availableNow: boolean; rating: number }>('drivers');
    const nearby = await drivers.nearby({
      near: { longitude: -122.4194, latitude: 37.7749 },
      radiusMeters: 3000,
      where: { availableNow: { eq: true }, rating: { gte: 4.5 } },
    });
    expect(nearby.shardId).toBe('pool-us-east-1');

    // Nearby by location ID (same collection & cross-collection) + backward-compatible findNearby alias
    await drivers.nearby({
      near: { id: 'drv_01' },
      radiusMeters: 2000,
      excludeSelf: true,
    });
    await drivers.nearby({
      near: { assetType: 'pickup_zones', id: 'zone_ferry_plaza' },
      radiusMeters: 3000,
    });
    await drivers.findNearby({
      longitude: -122.4194,
      latitude: 37.7749,
      radiusMeters: 3000,
    });

    await drivers.move('drv_01', { longitude: -122.41, latitude: 37.78 });
    expect(mockFetch).toHaveBeenCalledTimes(5);
    const lastCall = mockFetch.mock.calls[4];
    expect((lastCall?.[1]?.headers as Record<string, string>).Authorization).toBe('Bearer rad_live_test_123');
    const secondBody = JSON.parse(String(mockFetch.mock.calls[1]?.[1]?.body));
    expect(secondBody).toEqual({ near: { id: 'drv_01' }, radiusMeters: 2000, excludeSelf: true });
    const thirdBody = JSON.parse(String(mockFetch.mock.calls[2]?.[1]?.body));
    expect(thirdBody).toEqual({
      near: { assetType: 'pickup_zones', id: 'zone_ferry_plaza' },
      radiusMeters: 3000,
    });

    await expect(client.assets.listTypes()).rejects.toBeInstanceOf(RadiousApiError);
  });

  it('preserves literal types in defineAssetSchema helper', () => {
    const schema = defineAssetSchema({
      slug: 'restaurants',
      name: 'Restaurants',
      fields: [
        { key: 'rating', label: 'Rating', type: 'number', min: 1, max: 5, required: true, filterable: true },
      ],
    });
    expect(schema.slug).toBe('restaurants');
  });

  it('supports syncFromZod, publishable frontend clients, locations, areas, and dynamic media URLs', async () => {
    const calls: Array<{ url: string; method: string; auth?: string; body?: unknown }> = [];
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({
        url,
        method,
        auth: headers.Authorization,
        body: init?.body && typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
      });

      if (url.endsWith('/v1/asset-types/warehouses') && method === 'GET') {
        return new Response(
          JSON.stringify({ code: 'ASSET_TYPE_NOT_FOUND', message: 'Not found', statusCode: 404 }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/v1/asset-types') && method === 'POST') {
        return new Response(
          JSON.stringify({ assetType: { id: 'at_1', slug: 'warehouses', name: 'Warehouses', fields: [] }, typescriptInterface: '' }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/v1/locations/loc_123')) {
        return new Response(
          JSON.stringify({ entry: { id: 'loc_123', name: 'Warehouse A' }, location: { id: 'loc_123', name: 'Warehouse A' } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/v1/areas/boundaries/search')) {
        return new Response(
          JSON.stringify({ query: 'San Francisco', attribution: 'OSM', results: [] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/v1/areas/area_sf/locations')) {
        return new Response(
          JSON.stringify({ items: [], total: 0, center: { longitude: -122.4, latitude: 37.77 }, tookMs: 1, shardId: 's1' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });

    const backend = new RadiousClient({
      apiKey: 'rad_sk_live_backend_01',
      baseUrl: 'https://api.radious.test',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const WarehouseSchema = z.object({
      dockCount: z.number().min(1).max(50),
      coldStorage: z.boolean(),
      managerPhone: z.string(),
    });

    await backend.assets.syncFromZod({
      slug: 'warehouses',
      name: 'Warehouses',
      schema: WarehouseSchema,
      secretFields: ['managerPhone'],
      globalProperties: { price: true, contact: { enabled: true, visibility: 'secret' } },
    });

    const createCall = calls.find((c) => c.method === 'POST' && c.url.endsWith('/v1/asset-types'))!;
    expect(createCall).toBeDefined();
    expect((createCall.body as { fields: Array<{ key: string; visibility: string }> }).fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'dockCount', type: 'number', min: 1, max: 50 }),
        expect.objectContaining({ key: 'managerPhone', visibility: 'secret' }),
      ]),
    );

    // Publishable Next.js direct frontend client
    const frontend = createPublishableClient({
      publishableKey: 'rad_pk_live_nextjs_01',
      baseUrl: 'https://api.radious.test',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    await frontend.locations.get('loc_123', { mediaSize: 'medium' });
    await frontend.areas.searchBoundaries({ q: 'San Francisco' });
    await frontend.areas.locations('area_sf', { assetType: 'warehouses' });

    const locCall = calls.find((c) => c.url.includes('/v1/locations/loc_123'))!;
    const boundaryCall = calls.find((c) => c.url.includes('/v1/areas/boundaries/search'))!;
    const areaLocCall = calls.find((c) => c.url.includes('/v1/areas/area_sf/locations'))!;
    expect(locCall.auth).toBe('Bearer rad_pk_live_nextjs_01');
    expect(locCall.url).toContain('/v1/locations/loc_123?mediaSize=medium');
    expect(boundaryCall.url).toContain('/v1/areas/boundaries/search?q=San+Francisco');
    expect(areaLocCall.url).toContain('/v1/areas/area_sf/locations');

    // Dynamic R2 media delivery URL builder
    const transformedUrl = frontend.media.url('med_abc123', {
      width: 400,
      height: 300,
      fit: 'cover',
      format: 'webp',
      quality: 82,
    });
    expect(transformedUrl).toBe(
      'https://api.radious.test/v1/media/med_abc123?width=400&height=300&fit=cover&format=webp&quality=82',
    );
  });

  it('supports regions.list, media library list/delete, shared properties, and webhooks with areaIds', async () => {
    const captured: Array<{ url: string; method: string; headers: Record<string, string>; body?: unknown }> = [];
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      captured.push({
        url,
        method,
        headers: (init?.headers ?? {}) as Record<string, string>,
        body: init?.body && typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
      });
      if (method === 'DELETE') return new Response(null, { status: 204 });
      if (url.endsWith('/v1/regions')) {
        return new Response(
          JSON.stringify({
            regions: [{ id: 'aws-eu-central-1', slug: 'eu-central-1', label: 'Europe (Frankfurt)', shortLabel: 'EU Central', locationCity: 'Frankfurt, DE', active: true }],
            defaultRegion: 'aws-us-east-1',
            activeRegions: ['aws-us-east-1', 'aws-eu-central-1'],
            dedicatedProvisioningEnabled: true,
            dedicatedGraceDays: 14,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/v1/media')) {
        return new Response(JSON.stringify({ items: [], storage: 'r2', total: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/v1/properties')) {
        return new Response(JSON.stringify({ properties: [], globalPropertiesCatalog: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/v1/webhooks')) {
        return new Response(
          JSON.stringify({ webhook: { id: 'wh_1', areaIds: ['area_ams'], zoneIds: ['area_ams'] }, signingSecret: 'whsec_test' }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });

    const euClient = new RadiousClient({
      apiKey: 'rad_sk_live_eu_test',
      baseUrl: 'https://api.radious.test',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const regions = await euClient.regions.list();
    expect(regions.regions[0]?.id).toBe('aws-eu-central-1');
    await euClient.media.list({ kind: 'image', limit: 25 });
    await euClient.media.delete('img_123');
    await euClient.properties.list();
    await euClient.webhooks.create({
      name: 'Amsterdam Border',
      url: 'https://api.example.com/webhooks/radious',
      events: ['area.entered', 'area.exited'],
      areaIds: ['area_ams'],
    });

    expect(captured).toHaveLength(5);
    expect(captured.every((c) => c.headers.Authorization === 'Bearer rad_sk_live_eu_test')).toBe(true);
    expect(captured.every((c) => c.headers['X-Radious-Region'] === undefined)).toBe(true);
    expect(captured[1]?.url).toContain('/v1/media?kind=image&limit=25');
    expect(captured[2]?.method).toBe('DELETE');
    expect(captured[2]?.url).toContain('/v1/media/img_123');
    expect(captured[3]?.url).toContain('/v1/properties');
    expect((captured[4]?.body as { areaIds?: string[] }).areaIds).toEqual(['area_ams']);
  });
});
