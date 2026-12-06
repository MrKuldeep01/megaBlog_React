import { createAbortError } from "./errors";

// Identical in-flight requests share one underlying call. Each caller may pass
// its own AbortSignal: aborting rejects only that caller, and the shared call
// is cancelled once every caller has aborted.
const inflight = new Map();

export function dedupe(key, factory, signal) {
  if (signal?.aborted) return Promise.reject(createAbortError());

  let entry = inflight.get(key);
  if (!entry) {
    const controller = new AbortController();
    entry = { controller, refs: 0 };
    entry.promise = factory(controller.signal).finally(() => {
      if (inflight.get(key) === entry) inflight.delete(key);
    });
    entry.promise.catch(() => {}); // callers handle it; avoid unhandled-rejection noise
    inflight.set(key, entry);
  }

  const shared = entry;
  shared.refs += 1;
  if (!signal) return shared.promise;

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      shared.refs -= 1;
      if (shared.refs <= 0) {
        shared.controller.abort();
        if (inflight.get(key) === shared) inflight.delete(key);
      }
      reject(createAbortError());
    };
    signal.addEventListener("abort", onAbort, { once: true });
    shared.promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      }
    );
  });
}
