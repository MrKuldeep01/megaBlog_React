import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "../api/backend";

/**
 * "Load more" for a cursor-paginated list held by useQuery.
 * Expects the list response shape { [itemsKey]: [...], nextCursor }.
 * fetchPage(cursor, { signal }) returns the next page; it's appended into the
 * same cache entry via the query's mutate().
 */
export function useLoadMore({ data, mutate, fetchPage, itemsKey = "items" }) {
  const [state, setState] = useState({ isLoadingMore: false, error: null });
  const fetchPageRef = useRef(fetchPage);
  fetchPageRef.current = fetchPage;
  const controllerRef = useRef(null);
  useEffect(() => () => controllerRef.current?.abort(), []);

  const nextCursor = data?.nextCursor || null;

  const loadMore = useCallback(async () => {
    if (!nextCursor) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ isLoadingMore: true, error: null });
    try {
      const page = await fetchPageRef.current(nextCursor, { signal: controller.signal });
      if (controller.signal.aborted) return;
      mutate((prev) => (prev ? { ...prev, ...page, [itemsKey]: [...prev[itemsKey], ...page[itemsKey]] } : page));
      setState({ isLoadingMore: false, error: null });
    } catch (error) {
      if (!controller.signal.aborted && !isAbortError(error)) setState({ isLoadingMore: false, error });
    }
  }, [nextCursor, mutate, itemsKey]);

  return { hasMore: Boolean(nextCursor), loadMore, ...state };
}

export default useLoadMore;
