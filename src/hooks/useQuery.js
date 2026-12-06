import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { queryCache } from "../api/cache";
import { isAbortError } from "../api/backend";

const DEFAULT_STALE_TIME = 30 * 1000;
const IDLE = { error: null, isFetching: false };
const noop = () => {};

/**
 * Cached data fetching (stale-while-revalidate).
 * query: { key, fetcher({ signal }), staleTime?, persist?: { ttl }, enabled? }
 *   — usually a definition from src/api/queries, e.g. useQuery(postQueries.list()).
 * Cached data shows immediately; a refetch runs in the background when the
 * entry is missing, older than staleTime, or invalidated. In-flight requests
 * are aborted on unmount / key change and never update state.
 */
export function useQuery({ key, fetcher, staleTime = DEFAULT_STALE_TIME, persist, enabled = true }) {
  const active = enabled && key != null;

  const subscribe = useCallback((onChange) => (active ? queryCache.subscribe(key, onChange) : noop), [key, active]);
  const entry = useSyncExternalStore(subscribe, () => (active ? queryCache.peek(key) : undefined));

  // Fetch status is per hook instance and per key.
  const [status, setStatus] = useState({ key, ...IDLE });
  const current = active && status.key === key ? status : IDLE;

  const optionsRef = useRef();
  optionsRef.current = { fetcher, staleTime, persist };
  const controllerRef = useRef(null);

  const run = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus({ key, error: null, isFetching: true });
    try {
      const { fetcher: fetchFn, persist: persistOption } = optionsRef.current;
      const data = await queryCache.fetch(key, fetchFn, { signal: controller.signal, persist: persistOption });
      if (!controller.signal.aborted) setStatus({ key, ...IDLE });
      return data;
    } catch (error) {
      if (!controller.signal.aborted && !isAbortError(error)) setStatus({ key, error, isFetching: false });
      return undefined;
    }
  }, [key]);

  useEffect(() => {
    if (!active) return undefined;
    if (queryCache.isStale(key, optionsRef.current.staleTime)) run();
    const unsubscribe = queryCache.subscribe(key, (type) => {
      if (type === "invalidate") run();
    });
    return () => {
      unsubscribe();
      controllerRef.current?.abort();
    };
  }, [key, active, run]);

  const refetch = useCallback(() => (active ? run() : Promise.resolve(undefined)), [active, run]);

  // Local update of the cached data (value or updater fn), e.g. after a mutation.
  const mutate = useCallback(
    (data) => queryCache.set(key, data, { persist: optionsRef.current.persist }),
    [key]
  );

  return {
    data: entry?.data,
    error: current.error,
    isLoading: active && entry === undefined && !current.error,
    isRefreshing: current.isFetching && entry !== undefined,
    refetch,
    mutate,
  };
}

export default useQuery;
