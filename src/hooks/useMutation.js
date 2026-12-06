import { useCallback, useEffect, useRef, useState } from "react";
import { queryCache } from "../api/cache";

/**
 * Wraps a write call with pending/error state.
 * options: { invalidate?: string[] (cache keys/prefixes, invalidated on success),
 *            onSuccess?(result, variables), onError?(error, variables) }
 * mutate(vars) never throws (resolves undefined on error, error in state);
 * mutateAsync(vars) rethrows.
 */
export function useMutation(mutationFn, options = {}) {
  const [state, setState] = useState({ isPending: false, error: null });
  const latest = useRef();
  latest.current = { mutationFn, ...options };

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const safeSetState = useCallback((next) => {
    if (mounted.current) setState(next);
  }, []);

  const mutateAsync = useCallback(async (variables) => {
    const { mutationFn: fn, invalidate = [], onSuccess, onError } = latest.current;
    safeSetState({ isPending: true, error: null });
    try {
      const result = await fn(variables);
      invalidate.forEach((pattern) => queryCache.invalidate(pattern));
      await onSuccess?.(result, variables);
      safeSetState({ isPending: false, error: null });
      return result;
    } catch (error) {
      safeSetState({ isPending: false, error });
      onError?.(error, variables);
      throw error;
    }
  }, [safeSetState]);

  const mutate = useCallback((variables) => mutateAsync(variables).catch(() => undefined), [mutateAsync]);
  const reset = useCallback(() => safeSetState({ isPending: false, error: null }), [safeSetState]);

  return { mutate, mutateAsync, reset, ...state };
}

export default useMutation;
