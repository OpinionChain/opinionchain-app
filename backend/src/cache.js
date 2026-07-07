// A dead-simple in-memory TTL cache.
//
// One value per key. On read, if the cached value is still within its TTL we
// return it; otherwise we call the async producer, store the fresh result, and
// return that. Concurrent callers during a refresh share the same in-flight
// promise so we never fire duplicate contract reads for the same key.

const store = new Map(); // key -> { value, expiresAt } | { promise }

/**
 * Get `key` from cache, or produce it with `producer()` if missing/stale.
 * @param {string} key
 * @param {number} ttlMs how long a fresh value stays valid
 * @param {() => Promise<any>} producer async function that fetches the value
 */
export async function getCached(key, ttlMs, producer) {
  const entry = store.get(key);
  const now = Date.now();

  // Fresh value on hand — serve it.
  if (entry && entry.expiresAt && entry.expiresAt > now) {
    return entry.value;
  }

  // A refresh is already in flight — piggyback on it instead of starting another.
  if (entry && entry.promise) {
    return entry.promise;
  }

  // Miss or stale: produce a new value, recording the in-flight promise so
  // parallel requests coalesce onto it.
  const promise = (async () => {
    const value = await producer();
    store.set(key, { value, expiresAt: Date.now() + ttlMs });
    return value;
  })();

  store.set(key, { promise });

  try {
    return await promise;
  } catch (err) {
    // On failure, drop the entry so the next request retries cleanly.
    store.delete(key);
    throw err;
  }
}

/** Clear the whole cache (handy for tests or manual invalidation). */
export function clearCache() {
  store.clear();
}
