// Tiny pub/sub: on(event, fn) returns an unsubscribe; emit(event, ...args) calls listeners.
export function createEmitter() {
  const listeners = new Map();

  return {
    on(event, listener) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(listener);
      return () => {
        const set = listeners.get(event);
        set?.delete(listener);
        if (set?.size === 0) listeners.delete(event);
      };
    },
    emit(event, ...args) {
      // Copy first so a listener may unsubscribe while we iterate.
      [...(listeners.get(event) || [])].forEach((listener) => listener(...args));
    },
  };
}
