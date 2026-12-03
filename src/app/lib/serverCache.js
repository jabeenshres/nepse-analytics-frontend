/**
 * Small server-only TTL cache for non-user-specific market data.
 *
 * The Next.js data cache cannot be used safely here because backend calls carry
 * a per-user Authorization header. Market/analytics responses are identical for
 * every user, so they are keyed by URL only. Never use this for /me, users,
 * roles, portfolios, or anything else user-specific.
 */
const store = new Map();
const MAX_ENTRIES = 500;

export const TTL = {
  symbols: 60 * 60 * 1000,
  market: 20 * 1000,
  analysis: 5 * 60 * 1000,
  historical: 10 * 60 * 1000,
  detail: 30 * 1000,
};

function prune() {
  while (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

export function cached(key, ttlMs, loader) {
  const now = Date.now();
  const hit = store.get(key);

  if (hit && hit.expiresAt > now) {
    // Always return a promise: callers use await/.then/.catch, and the stored
    // value may be either the in-flight promise or the resolved data.
    return Promise.resolve(hit.value);
  }

  if (hit) store.delete(key);

  const promise = Promise.resolve()
    .then(loader)
    .then((value) => {
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      prune();
      return value;
    })
    .catch((error) => {
      store.delete(key);
      throw error;
    });

  // Cache the in-flight promise so concurrent renders share one request.
  store.set(key, { value: promise, expiresAt: now + ttlMs });
  prune();
  return promise;
}
