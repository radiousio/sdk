/**
 * Verifies an incoming `X-Radious-Signature` header (`t=<unix>,v1=<hex>`) using Web Crypto HMAC-SHA256.
 * Works across Node 20+, Cloudflare Workers, Deno, Bun, and modern runtimes without Node-only imports.
 */
export async function verifyWebhookSignature(options: {
  payload: string;
  signatureHeader: string;
  secret: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}): Promise<boolean> {
  const { payload, signatureHeader, secret, toleranceSeconds = 300 } = options;
  const parts = new Map<string, string>();
  for (const segment of signatureHeader.split(',')) {
    const [k, v] = segment.split('=');
    if (k && v) parts.set(k.trim(), v.trim());
  }

  const tsRaw = parts.get('t');
  const providedSig = parts.get('v1');
  if (!tsRaw || !providedSig) return false;

  const ts = Number.parseInt(tsRaw, 10);
  if (!Number.isFinite(ts)) return false;

  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (toleranceSeconds > 0 && Math.abs(now - ts) > toleranceSeconds) {
    return false;
  }

  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await globalThis.crypto.subtle.sign('HMAC', key, enc.encode(`${ts}.${payload}`));
  const expectedHex = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (expectedHex.length !== providedSig.length) return false;
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i += 1) {
    diff |= expectedHex.charCodeAt(i) ^ providedSig.charCodeAt(i);
  }
  return diff === 0;
}
