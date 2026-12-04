"use strict";

class ApiError extends Error {
  constructor(code, message, status = 500, details = null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.expose = status < 500;
  }
}

const err = {
  badRequest: (m, d) => new ApiError("BAD_REQUEST", m || "Bad request", 400, d),
  unauthorized: (m, d) => new ApiError("UNAUTHORIZED", m || "Unauthorized", 401, d),
  forbidden: (m, d) => new ApiError("FORBIDDEN", m || "Forbidden", 403, d),
  notFound: (m, d) => new ApiError("NOT_FOUND", m || "Not found", 404, d),
  conflict: (m, d) => new ApiError("CONFLICT", m || "Conflict", 409, d),
  validation: (m, d) => new ApiError("VALIDATION_FAILED", m || "Validation failed", 422, d),
  rateLimited: (m, d) => new ApiError("RATE_LIMITED", m || "Too many requests", 429, d),
  timeout: (m, d) => new ApiError("TIMEOUT", m || "Request timed out", 504, d),
  upstream: (m, d) => new ApiError("UPSTREAM_ERROR", m || "Upstream failed", 502, d),
  internal: (m, d) => new ApiError("INTERNAL_ERROR", m || "Internal error", 500, d),
  unavailable: (m, d) => new ApiError("SERVICE_UNAVAILABLE", m || "Unavailable", 503, d)
};

function isApiError(e) {
  return e instanceof ApiError;
}

function toApiError(e) {
  if (isApiError(e)) return e;
  // SSRF-guard errors (src/services/fetchValidatedUrl.js) already carry
  // an HTTP status + public-safe message — honour them instead of 500.
  if (e && typeof e.statusCode === "number") {
    return new ApiError(e.code || "UPSTREAM_ERROR", e.message, e.statusCode);
  }
  if (e && e.code === "ECONNABORTED") return err.timeout();
  if (e && e.response && e.response.status === 429) return err.rateLimited();
  if (e && e.response && e.response.status === 404) return err.notFound();
  return err.internal();
}

module.exports = { ApiError, err, isApiError, toApiError };
