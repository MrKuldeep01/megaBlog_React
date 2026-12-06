import { ApiError, isAbortError } from "./errors";
import { emitUnauthorized } from "./authEvents";

// Default interceptors, each one small and single-purpose. Installed by
// client.js; more can be added anywhere with client.interceptors.*.use().

// Request: plain objects are sent as JSON; FormData goes through untouched
// (the browser sets the multipart boundary).
export function serializeBody(config) {
  const { body } = config;
  if (body === undefined || body === null || body instanceof FormData || typeof body === "string") return config;
  return {
    ...config,
    headers: { "Content-Type": "application/json", ...config.headers },
    body: JSON.stringify(body),
  };
}

// Response: parse the JSON body (empty/invalid body -> {}).
export async function parseJson(result) {
  const data = result.status === 204 ? {} : await result.response.json().catch(() => ({}));
  return { ...result, data };
}

// Response: non-2xx -> ApiError(.status, .message); anything else unexpected
// becomes an ApiError too. Aborts stay AbortErrors.
export const normalizeErrors = {
  onFulfilled(result) {
    if (result.response.ok) return result;
    throw new ApiError(result.data?.message || `Request failed (${result.status})`, {
      status: result.status,
      data: result.data,
      config: result.config,
    });
  },
  onRejected(error) {
    if (error instanceof ApiError || isAbortError(error)) throw error;
    throw new ApiError(error?.message || "Something went wrong", { cause: error });
  },
};

// Response: a 401 on an authed call means the session is gone.
export function notifyUnauthorized(error) {
  if (error?.status === 401 && error.config?.auth !== false) emitUnauthorized(error);
  throw error;
}

// Dev-only timing log.
export const devTiming = {
  onRequest(config) {
    return { ...config, startedAt: performance.now() };
  },
  log(config, outcome) {
    if (!config?.startedAt) return;
    const ms = Math.round(performance.now() - config.startedAt);
    console.debug(`[api] ${config.method} ${config.url} -> ${outcome} (${ms} ms)`);
  },
  onFulfilled(result) {
    devTiming.log(result.config, result.status);
    return result;
  },
  onRejected(error) {
    devTiming.log(error?.config, isAbortError(error) ? "aborted" : error?.status ?? "error");
    throw error;
  },
};

export function installDefaultInterceptors(client) {
  const { request, response } = client.interceptors;
  request.use(serializeBody);
  response.use(parseJson);
  response.use(normalizeErrors.onFulfilled, normalizeErrors.onRejected);
  response.use(undefined, notifyUnauthorized);

  if (import.meta.env.DEV) {
    request.use(devTiming.onRequest);
    response.use(devTiming.onFulfilled, devTiming.onRejected);
  }
}
