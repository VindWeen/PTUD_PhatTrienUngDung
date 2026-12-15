// Short-lived, memory-only reads. Never persist personal data across sessions.
const entries = new Map();
let revision = 0;

export function clearReadCache() { revision += 1; entries.clear(); }
export function invalidateReadCache(key) { entries.delete(key); }

export function peekReadCache(key) {
  if (!key) return { hit: false, value: undefined };
  const existing = entries.get(key);
  if (existing && existing.hasValue && existing.expiresAt > Date.now()) {
    return { hit: true, value: existing.value };
  }
  return { hit: false, value: undefined };
}

export async function cachedRead(key, read, maxAge = 60000) {
  const existing = entries.get(key);
  if (existing && existing.expiresAt > Date.now()) return existing.promise;
  for (const [entryKey, entry] of entries) {
    if (entry.expiresAt <= Date.now()) entries.delete(entryKey);
  }
  if (entries.size >= 150) entries.delete(entries.keys().next().value);
  const startedAtRevision = revision;
  const entry = { expiresAt: Infinity, promise: null, hasValue: false, value: undefined };
  entry.promise = Promise.resolve().then(read).then((value) => {
    if (revision === startedAtRevision && entries.get(key) === entry) {
      entry.hasValue = true;
      entry.value = value;
      entry.expiresAt = Date.now() + maxAge;
    }
    return value;
  }).catch((error) => {
    if (entries.get(key) === entry) entries.delete(key);
    throw error;
  });
  entries.set(key, entry);
  return entry.promise;
}
