import config from "../../config/env";
import { ApiError } from "./errors";
import { dedupe } from "./dedupe";
import { installDefaultInterceptors } from "./interceptors";

// Registrable interceptor chain: use(onFulfilled, onRejected) -> id, eject(id).
// Handlers run in registration order (request and response alike).
function createInterceptorManager() {
  const handlers = new Map();
  let nextId = 0;
  return {
    use(onFulfilled, onRejected) {
      nextId += 1;
      handlers.set(nextId, { onFulfilled, onRejected });
      return nextId;
    },
    eject(id) {
      handlers.delete(id);
    },
    list: () => [...handlers.values()],
  };
}

export const interceptors = {
  request: createInterceptorManager(),
  response: createInterceptorManager(),
};

function buildUrl(path, params) {
  const query = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.append(key, value);
  });
  const qs = query.toString();
  return `${config.apiUrl}${path}${qs ? `?${qs}` : ""}`;
}

// The only place that calls fetch. Result shape passed to response interceptors:
// { response, status, data, config } (`data` is filled by the parse interceptor).
async function dispatch(requestConfig) {
  const { url, method, headers, body, signal } = requestConfig;
  try {
    const response = await fetch(url, { method, headers, body, signal, credentials: "include" });
    return { response, status: response.status, data: undefined, config: requestConfig };
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("Network error — check your connection", { status: 0, config: requestConfig, cause: error });
  }
}

function chain(promise, handlers) {
  return handlers.reduce((acc, { onFulfilled, onRejected }) => acc.then(onFulfilled, onRejected), promise);
}

function run(requestConfig) {
  const sent = chain(Promise.resolve(requestConfig), interceptors.request.list()).then(dispatch);
  return chain(sent, interceptors.response.list()).then((result) => result.data);
}

/**
 * Single entry point for every API call. Resolves to the parsed JSON body.
 * options: { method, body (object | FormData), params, headers, signal,
 *            auth (default true; false = a 401 here is not a session expiry),
 *            dedupe (default true for GET) }
 */
export function request(path, options = {}) {
  const { method = "GET", body, params, headers, signal, auth = true, dedupe: shouldDedupe = true } = options;
  const url = buildUrl(path, params);
  const make = (requestSignal) =>
    run({ url, path, method, body, params, headers: { ...headers }, signal: requestSignal, auth });

  if (method === "GET" && shouldDedupe) return dedupe(`GET ${url}`, make, signal);
  return make(signal);
}

const client = { request, interceptors };
installDefaultInterceptors(client);

export default client;
