/** Error carrying an HTTP status so the error middleware can respond correctly. */
export class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'AppError';
    this.status = status;
  }
}
