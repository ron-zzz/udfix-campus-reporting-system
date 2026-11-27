// Tiny in-memory sliding-window limiter (no dependency).
// shortcut: in-memory, per-instance on Vercel; move to Supabase/Redis if abused
export function createLimiter(max, windowMs, now = Date.now) {
  const hits = new Map(); // key -> timestamps inside the window
  return {
    // Counts one hit. Returns { ok: true } or { ok: false, retryAfterSeconds }.
    take(key) {
      const t = now();
      const recent = (hits.get(key) || []).filter((at) => t - at < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((recent[0] + windowMs - t) / 1000)) };
      }
      recent.push(t);
      hits.set(key, recent);
      if (hits.size > 10_000) { // drop idle keys so the map can't grow without bound
        for (const [k, list] of hits) if (!list.some((at) => t - at < windowMs)) hits.delete(k);
      }
      return { ok: true };
    },
  };
}

// Allowed failures in a window, given failure count AFTER this request recorded its own
// failure row (record first, then count, so parallel requests are counted).
export const overFailureCap = (failuresIncludingThis, max) => failuresIncludingThis > max;

// NLP wait: a hosted service (Render free tier) can take 30-60 s to wake; localhost is fast.
export function defaultNlpTimeoutMs(url, envValue) {
  if (Number(envValue)) return Number(envValue);
  try {
    const { hostname } = new URL(url);
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname) ? 5000 : 45000;
  } catch {
    return 45000;
  }
}
