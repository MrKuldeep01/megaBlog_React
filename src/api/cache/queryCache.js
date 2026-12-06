import storage from "../../utils/storage";
import { createEmitter } from "../../utils/emitter";
import { createAbortError } from "../backend/errors";

// Generic cache for query results: memory first, optionally persisted to
// localStorage per entry ({ persist: { ttl } }). Entries are immutable
// { data, updatedAt, invalidated, persist } objects, replaced on every change,
// so React can subscribe with useSyncExternalStore.
//
// Keys are strings like "posts:list" or "posts:detail:my-slug". A pattern
// ending in ":" matches every key with that prefix; otherwise it's exact.
// Convention: user-specific keys start with "user:" (cleared on logout).

const PERSIST_PREFIX = "q:";
const entries = new Map();
const checkedStorage = new Set(); // keys already looked up in storage
const emitter = createEmitter();

const matches = (key, pattern) => key === pattern || (pattern.endsWith(":") && key.startsWith(pattern));

function persistedKeys(pattern) {
  const prefix = pattern.endsWith(":") ? pattern : null;
  return storage
    .keys(PERSIST_PREFIX + (prefix || pattern))
    .map((key) => key.slice(PERSIST_PREFIX.length))
    .filter((key) => matches(key, pattern));
}

function matchingKeys(pattern) {
  const keys = new Set([...entries.keys()].filter((key) => matches(key, pattern)));
  persistedKeys(pattern).forEach((key) => keys.add(key));
  return [...keys];
}

// Lazily loads a persisted entry into memory (once per key).
function hydrate(key) {
  if (entries.has(key) || checkedStorage.has(key)) return;
  checkedStorage.add(key);
  const saved = storage.get(PERSIST_PREFIX + key);
  if (saved) {
    entries.set(key, { data: saved.data, updatedAt: saved.updatedAt, invalidated: false, persist: { ttl: saved.ttl } });
  }
}

function write(key, entry) {
  entries.set(key, entry);
  if (entry.persist) {
    const { ttl } = entry.persist;
    storage.set(PERSIST_PREFIX + key, { data: entry.data, updatedAt: entry.updatedAt, ttl }, { ttl });
  }
}

const queryCache = {
  // Current entry (memory, else persisted) or undefined.
  peek(key) {
    hydrate(key);
    return entries.get(key);
  },

  getData(key) {
    return queryCache.peek(key)?.data;
  },

  // Keys (memory + persisted) matching a key or "prefix:" pattern.
  keys(pattern) {
    return matchingKeys(pattern);
  },

  // `data` may be an updater (prev) => next. `persist` defaults to the entry's.
  // `keepFreshness: true` (local patches, e.g. optimistic updates) keeps the
  // entry's updatedAt/invalidated, so a pending refetch isn't cancelled.
  set(key, data, { persist, keepFreshness = false } = {}) {
    const prev = queryCache.peek(key);
    const next = typeof data === "function" ? data(prev?.data) : data;
    const persistOption = persist !== undefined ? persist || null : prev?.persist || null;
    if (!persistOption) storage.remove(PERSIST_PREFIX + key);
    const fresh = !keepFreshness || !prev;
    write(key, {
      data: next,
      updatedAt: fresh ? Date.now() : prev.updatedAt,
      invalidated: fresh ? false : prev.invalidated,
      persist: persistOption,
    });
    emitter.emit(key, "set");
    return next;
  },

  isStale(key, staleTime = 0) {
    const entry = queryCache.peek(key);
    return !entry || entry.invalidated || Date.now() - entry.updatedAt > staleTime;
  },

  // Runs fetcher({ signal }) and stores the result — unless the caller aborted,
  // in which case it rejects with AbortError and the cache stays untouched.
  async fetch(key, fetcher, { signal, persist } = {}) {
    const data = await fetcher({ signal });
    if (signal?.aborted) throw createAbortError();
    return queryCache.set(key, data, { persist });
  },

  // Marks matching entries stale (cached data is kept and still shown) and
  // tells mounted queries to refetch. Persisted copies are dropped.
  invalidate(pattern) {
    matchingKeys(pattern).forEach((key) => {
      storage.remove(PERSIST_PREFIX + key);
      const entry = entries.get(key);
      if (entry) entries.set(key, { ...entry, invalidated: true });
      emitter.emit(key, "invalidate");
    });
  },

  // Deletes matching entries from memory and storage.
  remove(pattern) {
    matchingKeys(pattern).forEach((key) => {
      storage.remove(PERSIST_PREFIX + key);
      entries.delete(key);
      emitter.emit(key, "remove");
    });
  },

  clear() {
    const keys = [...entries.keys()];
    entries.clear();
    storage.removeByPrefix(PERSIST_PREFIX);
    keys.forEach((key) => emitter.emit(key, "remove"));
  },

  // listener(type) with type "set" | "invalidate" | "remove". Returns unsubscribe.
  subscribe(key, listener) {
    return emitter.on(key, listener);
  },
};

export default queryCache;
