// Error carrying an HTTP status — thrown from services, rendered by errorHandler.
export default class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
