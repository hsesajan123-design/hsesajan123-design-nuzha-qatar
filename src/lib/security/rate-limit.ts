/**
 * Small in-memory token bucket per key (IP + route). Good enough for a single instance / serverless
 * warm instance; for multi-region production use Upstash Redis or Vercel Firewall rate-limit rules.
 */
const buckets = new Map<string, { tokens: number; at: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: limit, at: now };
  b.tokens = Math.min(limit, b.tokens + ((now - b.at) / windowMs) * limit);
  b.at = now;
  if (b.tokens < 1) {
    buckets.set(key, b);
    return false;
  }
  b.tokens -= 1;
  buckets.set(key, b);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (now - v.at > windowMs * 2) buckets.delete(k);
  return true;
}

export function clientIp(h: Headers) {
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
