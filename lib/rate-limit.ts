/**
 * Lightweight in-memory sliding-window rate limiter.
 * Suitable for a single-instance deployment. For multi-instance/serverless
 * production use a shared store (Upstash Redis / Postgres) — see docs/DEPLOYMENT.md.
 */
type Bucket = { hits: number[]; blockedUntil?: number };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export type RateLimitResult = { ok: boolean; remaining: number; retryAfter: number };

export function rateLimit(key: string, limit: number, windowMs: number, blockMs = 0): RateLimitResult {
  const now = Date.now();
  if (buckets.size > MAX_KEYS) buckets.clear();

  const bucket = buckets.get(key) ?? { hits: [] };
  if (bucket.blockedUntil && bucket.blockedUntil > now) {
    buckets.set(key, bucket);
    return { ok: false, remaining: 0, retryAfter: Math.ceil((bucket.blockedUntil - now) / 1000) };
  }
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    if (blockMs) bucket.blockedUntil = now + blockMs;
    buckets.set(key, bucket);
    return { ok: false, remaining: 0, retryAfter: Math.ceil(windowMs / 1000) };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return { ok: true, remaining: limit - bucket.hits.length, retryAfter: 0 };
}

/** Test helper — clears all buckets. */
export function resetRateLimits() {
  buckets.clear();
}
