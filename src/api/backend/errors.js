// Every failed request rejects with an ApiError (status 0 = network failure),
// except aborts, which keep the native AbortError so callers can ignore them.
export class ApiError extends Error {
  constructor(message, { status = 0, data = null, config = null, cause } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.config = config;
  }
}

export const isAbortError = (error) => error?.name === "AbortError";

export const createAbortError = () => new DOMException("The request was aborted", "AbortError");
