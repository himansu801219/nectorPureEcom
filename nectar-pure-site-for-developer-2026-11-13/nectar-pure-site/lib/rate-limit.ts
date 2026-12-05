// Fixed-window rate limiter kept in memory. On Vercel each warm function
// instance keeps its own counters, so this is a best-effort brake against
// scripted abuse; for strict global limits swap in Upstash Redis (see README).
type Bucket = { count: number; reset: number };

const store: Map<string, Bucket> =
  ((globalThis as Record<string, unknown>).__npRateLimit as Map<string, Bucket>) ?? new Map();
(globalThis as Record<string, unknown>).__npRateLimit = store;

let lastSweep = 0;

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    for (const [k, b] of store) if (b.reset <= now) store.delete(k);
    lastSweep = now;
  }
  const b = store.get(key);
  if (!b || b.reset <= now) {
    store.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.count += 1;
  if (b.count > limit) return { ok: false, retryAfter: Math.ceil((b.reset - now) / 1000) };
  return { ok: true, retryAfter: 0 };
}
