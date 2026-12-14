import "server-only";

const buckets = new Map<string, number[]>();
let lastSweep = Date.now();

/**
 * Sliding-window in-memory limiter. Good enough for a single instance; put a shared store
 * (Redis) or a WAF in front when running several replicas.
 */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [k, hits] of buckets) if (now - (hits.at(-1) ?? 0) > windowMs) buckets.delete(k);
  }
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  const ok = hits.length < limit;
  if (ok) hits.push(now);
  buckets.set(key, hits);
  return {
    ok,
    retryAfter: ok ? 0 : Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000)),
  };
}
