// Namespaced, JSON-safe localStorage wrapper with TTL + versioning.
// Every call is a safe no-op when localStorage is missing, blocked or full.
// Never store secrets here (auth stays in the httpOnly cookie).

const PREFIX = "lafz:";
// Bump when the stored format changes: every old "lafz:" entry is wiped once.
const VERSION = 1;
const VERSION_KEY = `${PREFIX}__version`;

function resolveBackend() {
  try {
    const store = window.localStorage;
    const probe = `${PREFIX}__probe`;
    store.setItem(probe, probe);
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

const backend = resolveBackend();

function ownKeys() {
  if (!backend) return [];
  const keys = [];
  for (let i = 0; i < backend.length; i += 1) {
    const key = backend.key(i);
    if (key?.startsWith(PREFIX) && key !== VERSION_KEY) keys.push(key);
  }
  return keys;
}

function read(fullKey) {
  try {
    const raw = backend.getItem(fullKey);
    if (raw === null) return undefined;
    const entry = JSON.parse(raw);
    if (entry.e && entry.e <= Date.now()) {
      backend.removeItem(fullKey);
      return undefined;
    }
    return entry;
  } catch {
    // Corrupt entry: drop it.
    backend.removeItem(fullKey);
    return undefined;
  }
}

function pruneExpired() {
  ownKeys().forEach(read);
}

(function migrate() {
  if (!backend) return;
  try {
    if (backend.getItem(VERSION_KEY) === String(VERSION)) return;
    ownKeys().forEach((key) => backend.removeItem(key));
    backend.setItem(VERSION_KEY, String(VERSION));
  } catch {
    // Ignore: storage just stays empty.
  }
})();

const storage = {
  isAvailable: Boolean(backend),

  // Returns the stored value, or `fallback` when missing/expired/unavailable.
  get(key, fallback = null) {
    if (!backend) return fallback;
    const entry = read(PREFIX + key);
    return entry ? entry.v : fallback;
  },

  // ttl in ms (optional). Returns false when the value couldn't be stored.
  set(key, value, { ttl } = {}) {
    if (!backend) return false;
    let raw;
    try {
      raw = JSON.stringify({ v: value, e: ttl ? Date.now() + ttl : null });
    } catch {
      return false; // not JSON-serialisable
    }
    try {
      backend.setItem(PREFIX + key, raw);
      return true;
    } catch {
      // Probably full: drop expired entries and retry once.
      pruneExpired();
      try {
        backend.setItem(PREFIX + key, raw);
        return true;
      } catch {
        return false;
      }
    }
  },

  remove(key) {
    if (backend) backend.removeItem(PREFIX + key);
  },

  // Keys (without the "lafz:" namespace) that start with `prefix`.
  keys(prefix = "") {
    return ownKeys()
      .map((key) => key.slice(PREFIX.length))
      .filter((key) => key.startsWith(prefix));
  },

  removeByPrefix(prefix) {
    storage.keys(prefix).forEach((key) => storage.remove(key));
  },

  clear() {
    storage.removeByPrefix("");
  },
};

export default storage;
