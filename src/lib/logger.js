"use strict";

const pino = require("pino");
const env = require("../config/env");

module.exports = pino({
  level: env.logLevel,
  base: { service: env.otelServiceName, version: "4.0.1", env: env.node },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "*.token",
      "*.secret",
      "*.password"
    ],
    censor: "[REDACTED]"
  }
});
