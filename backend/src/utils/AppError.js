// Error with an HTTP status code, used for expected failures (bad input, no access, not found...)
export default class AppError extends Error {
  constructor(message, statusCode = 400, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}
