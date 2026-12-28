export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

// Per-item sync rejection; does not abort the whole batch.
export class Rejection extends Error {
  constructor(reason, message = reason) {
    super(message);
    this.name = 'Rejection';
    this.reason = reason;
  }
}
