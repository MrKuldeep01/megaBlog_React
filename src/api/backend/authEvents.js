import { createEmitter } from "../../utils/emitter";

// App-level "unauthorized" signal. The client emits it on a 401 from an authed
// call; the app subscribes (App.jsx) and logs out. Keeps Redux out of the client.
const emitter = createEmitter();
const EVENT = "unauthorized";
// Several parallel requests can 401 together: report that only once.
const COALESCE_MS = 1000;
let lastEmittedAt = 0;

export function onUnauthorized(listener) {
  return emitter.on(EVENT, listener);
}

export function emitUnauthorized(error) {
  const now = Date.now();
  if (now - lastEmittedAt < COALESCE_MS) return;
  lastEmittedAt = now;
  emitter.emit(EVENT, error);
}
