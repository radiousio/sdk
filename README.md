<p align="center">
  <a href="https://radious.io">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/radiousio/sdk/main/assets/banner-dark.png" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/radiousio/sdk/main/assets/banner-light.png" />
      <img alt="Radious TypeScript SDK — Spatial search & live tracking for TypeScript" src="https://raw.githubusercontent.com/radiousio/sdk/main/assets/banner-light.png" width="100%" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/radiousio/sdk/actions/workflows/ci.yml"><img src="https://github.com/radiousio/sdk/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-189856?style=flat" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5%2B-2A85C8?style=flat&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/runtime-Node%20%7C%20Edge%20%7C%20Browser-0E0E11?style=flat" alt="Runtimes" />
  <a href="https://radious.io/documentation"><img src="https://img.shields.io/badge/docs-radious.io-EB5628?style=flat" alt="Documentation" /></a>
</p>

<p align="center">
  <strong>Give your app spatial superpowers</strong> — without wiring up PostGIS, Redis pub/sub, S3 image pipelines, or polygon geofence math yourself.
</p>

<p align="center">
  <a href="#-30-second-quickstart">Quickstart</a> ·
  <a href="#-recipe-book">Recipe Book</a> ·
  <a href="#-zero-config-geo-routing">Auto Routing</a> ·
  <a href="https://github.com/radiousio/mcp">MCP Server for AI Agents</a> ·
  <a href="https://radious.io/documentation">Full Docs</a>
</p>

---

## ✨ What's inside the box?

| Capability | Why you'll love it |
| :--- | :--- |
| 🧭 **Sub-second Nearby & Area Search** | Query around coordinates, around another location ID, or inside any saved city polygon — with typed `where` filters, sorting, and `nin` exclusions. |
| ⚡ **Bidirectional Live WebSockets** | Stream GPS moves in and watch assets enter, move, update, or exit live views. Anchor to a moving location ID and the search radius auto-recenters. |
| 🧩 **Schema-as-Code with Zod** | Push a `z.object(...)` straight to Radious with `syncFromZod()`. Mark fields `secret` and they vanish automatically on browser keys. |
| 🗺️ **Real City Boundaries & Operating Areas** | Search real administrative polygons (`searchBoundaries`) and trigger HMAC-signed webhooks whenever an asset enters or leaves. |
| 🖼️ **Managed Edge Media & Shared Properties** | Upload avatars, images, or videos for automatic WebP/AVIF transforms, and share typed properties cleanly across asset collections. |
| 🔐 **Three Built-In Trust Levels** | Server secret keys (`rad_sk_...`), read-only browser keys (`rad_pk_...`), and owner-locked short-lived client tokens (`rad_tok_...`). |

---

## 🚀 30-Second Quickstart

Install the SDK alongside Zod:

```bash
npm install @radious.io/sdk zod
```

Drop a pin, find what's nearby, and stream live movement in 25 lines — just pass your API key (routes automatically to your workspace's home region):

```ts
import { RadiousClient } from '@radious.io/sdk';

const radious = new RadiousClient({
  apiKey: process.env.RADIOUS_API_KEY!, // defaults to https://api.radious.io
});

const stays = radious.collection<{ bedrooms: number; petFriendly: boolean }>('stays');

// 1. Place a location on the map
await stays.upsert({
  externalId: 'stay_ams_42',
  title: 'Canal House Loft · Jordaan',
  location: { longitude: 4.8839, latitude: 52.3752 },
  price: { amount: 189, currency: 'EUR', unit: 'night' },
  availability: { available: true, state: 'available' },
  data: { bedrooms: 2, petFriendly: true },
});

// 2. Find available stays within 2 km, sorted closest first
const { items } = await stays.nearby({
  near: { longitude: 4.8952, latitude: 52.3702 },
  radiusMeters: 2000,
  sort: 'closest',
  where: { availability: { eq: true }, 'price.amount': { lte: 220 } },
});

// 3. Watch live updates over WebSocket
const sub = await stays.watchNearby(
  { longitude: 4.8952, latitude: 52.3702, radiusMeters: 2000 },
  (event) => console.log(event.type, event),
);
```

---

## 🗺️ How One SDK Talks to Everything

```mermaid
flowchart LR
  App["Your App (Next.js · Node · Edge · Mobile)"] --> SDK["@radious.io/sdk"]
  SDK -->|REST + Auto Key Routing| Edge["Radious Global Edge"]
  SDK -->|WSS /v1/realtime| Edge
  Edge --> Geo["PostGIS Spatial Shards<br/>US · EU GDPR · APAC"]
  Edge --> Media["Regional Media CDN<br/>WebP · AVIF · MP4"]
  Edge --> Hooks["Area Webhooks<br/>HMAC-SHA256 Signed"]
```

---

## 🍳 Recipe Book

Click any recipe to expand a copy-paste snippet:

<details>
<summary><strong>🍜 1. Sync a Zod schema with private fields (auto-stripped for browsers)</strong></summary>

```ts
import { z } from 'zod';
import { RadiousClient } from '@radious.io/sdk';

const radious = new RadiousClient({ apiKey: process.env.RADIOUS_API_KEY! });

const StaySchema = z.object({
  bedrooms: z.number().min(1).max(20),
  petFriendly: z.boolean(),
  gateCode: z.string().optional(), // stays server-only!
});

await radious.assets.syncFromZod({
  slug: 'stays',
  name: 'Vacation Stays',
  schema: StaySchema,
  secretFields: ['gateCode'],
  globalProperties: {
    title: true,
    price: true,
    availability: true,
    images: true,
    rating: true,
    contact: { enabled: true, visibility: 'secret' },
  },
});
```

</details>

<details>
<summary><strong>🌍 2. Direct Next.js / Browser reads with a Publishable Key (zero backend proxy)</strong></summary>

```ts
import { createPublishableClient } from '@radious.io/sdk';

// Safe for client components — strictly read-only, secret fields stripped server-side
export const radiousPublic = createPublishableClient({
  publishableKey: process.env.NEXT_PUBLIC_RADIOUS_PUBLISHABLE_KEY!,
});

const { items } = await radiousPublic.collection('stays').nearby({
  near: { longitude: 115.138, latitude: -8.655 },
  radiusMeters: 5000,
  mediaSize: 'medium',
  where: { 'price.amount': { lte: 250 }, availability: { eq: true } },
});
```

</details>

<details>
<summary><strong>📍 3. Import a real city polygon & verify enter/exit webhooks on the Edge</strong></summary>

```ts
import { RadiousClient, verifyWebhookSignature } from '@radious.io/sdk';

const radious = new RadiousClient({ apiKey: process.env.RADIOUS_API_KEY! });

// Search & save a real administrative boundary
const { results } = await radious.areas.searchBoundaries({ q: 'Amsterdam', country: 'NL' });
const { area } = await radious.areas.create({
  name: results[0]!.name,
  shape: 'polygon',
  geometry: results[0]!.geometry,
  source: results[0]!.source,
});

// Subscribe to area enter/exit events
const { signingSecret } = await radious.webhooks.create({
  name: 'City Perimeter Alert',
  url: 'https://api.yourapp.com/webhooks/radious',
  events: ['area.entered', 'area.exited'],
  areaIds: [area.id],
});

// Verify incoming webhooks anywhere (Node 20+, Cloudflare Workers, Deno, Bun — Web Crypto)
const valid = await verifyWebhookSignature({
  payload: rawBody,
  signatureHeader: request.headers.get('x-radious-signature') ?? '',
  secret: process.env.RADIOUS_WEBHOOK_SECRET!,
});
```

</details>

<details>
<summary><strong>🖼️ 4. Upload once, transform on the fly & manage media / shared properties</strong></summary>

```ts
const { image } = await radious.media.upload(file, {
  kind: 'image',
  filename: 'rooftop.jpg',
  alt: 'Canal view terrace',
});

// Preset size or custom on-the-fly AVIF/WebP crop (cached immutably at the edge)
const heroAvif = radious.media.url(image!.mediaId!, {
  width: 960,
  height: 540,
  fit: 'cover',
  format: 'avif',
  quality: 82,
});

// List workspace media & reusable shared properties
const { items: gallery } = await radious.media.list({ kind: 'image', limit: 25 });
const { properties } = await radious.properties.list();
```

</details>

<details>
<summary><strong>🎫 5. Mint a short-lived GPS or owner-locked Client Token</strong></summary>

```ts
// Lock a mobile app to moving only one driver — zero chance of spoofing other drivers
const driverToken = await radious.tokens.mintClientToken({
  scopes: ['move'],
  assetTypes: ['drivers'],
  entryId: 'drv_01',
  expiresInSeconds: 3600,
});

// Or let an end-user manage up to 3 of their own listings directly from the browser
const hostToken = await radious.tokens.mintClientToken({
  scopes: ['read', 'write', 'move'],
  assetTypes: ['stays'],
  ownerId: 'user_42',
  ownerType: 'user',
  maxEntriesPerOwner: 3,
  expiresInSeconds: 3600,
});
```

</details>

---

## 🌐 Zero-Config Geo-Routing

Every Radious workspace lives in the data-residency region you pick at creation — **US East (Virginia)**, **Europe (Frankfurt — strict EU GDPR database + media)**, or **Asia Pacific (Singapore)**.

Your API keys and signed client tokens carry your workspace's regional routing automatically, so Radious Edge routes every HTTP request and WebSocket straight to your home region on the very first call — **no manual region config needed**.

---

## 📦 Clean Dual Entrypoints

- `@radious.io/sdk` — Full client (`RadiousClient`, `createPublishableClient`, `RadiousRealtimeSession`, `verifyWebhookSignature`, `RadiousApiError`) plus all schemas and geo helpers.
- `@radious.io/sdk/schemas` — Pure Zod schemas, plan definitions, and geospatial math helpers (`haversineDistanceMeters`, `pointInGeometry`, `zodObjectToFields`) with zero HTTP/WebSocket code.

---

## 🤖 Building with AI Agents?

Check out the companion **[`@radious.io/mcp`](https://github.com/radiousio/mcp)** server — give Claude, Cursor, Windsurf, or Antigravity 24 live spatial tools and 7 self-teaching integration playbooks.

## 🔐 Security & License

- **Security:** Found a vulnerability? Please email **security@radious.io** (see [SECURITY.md](./SECURITY.md)).
- **Support & Docs:** [radious.io/documentation](https://radious.io/documentation) · [radious.io/support](https://radious.io/support)
- **License:** [MIT](./LICENSE) © 2026 Radious
