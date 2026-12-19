/** Browser replacement for src/http.js. API handlers only need HttpError. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
