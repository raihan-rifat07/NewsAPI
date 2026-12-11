"use strict";

const { toApiError } = require("../lib/errors");
const logger = require("../lib/logger");
const env = require("../config/env");

function notFound(req, res) {
  res.status(404).json({
    status: false,
    error: {
      code: "NOT_FOUND",
      message: "Endpoint not found",
      path: req.path,
      requestId: req.id
    }
  });
}

function errorHandler(e, req, res, next) {
  const apiErr = toApiError(e);
  const level = apiErr.status >= 500 ? "error" : "warn";

  logger[level](
    {
      requestId: req.id,
      code: apiErr.code,
      status: apiErr.status,
      path: req.path,
      method: req.method,
      err: e && e.message,
      stack: e && e.stack
    },
    "request error"
  );

  const payload = {
    status: false,
    error: {
      code: apiErr.code,
      message: apiErr.expose ? apiErr.message : "Internal server error",
      requestId: req.id,
      docs: (env.baseUrl || "") + "/docs#errors"
    }
  };

  if (apiErr.details && apiErr.expose) payload.error.details = apiErr.details;
  // Stack traces stay in the log — NODE_ENV defaults to development, so
  // gating on it leaked stacks (and file paths) in deployed responses.

  res.status(apiErr.status).json(payload);
}

module.exports = { notFound, errorHandler };
