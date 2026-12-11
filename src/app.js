"use strict";

const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
const pinoHttp = require("pino-http");

const env = require("./config/env");
const logger = require("./lib/logger");
const metrics = require("./services/metrics");

const requestId = require("./middleware/requestId");
const apiVersion = require("./middleware/apiVersion");
const contentNegotiation = require("./middleware/contentNegotiation");
const etag = require("./middleware/etag");
const cacheControl = require("./middleware/cacheControl");
const ddos = require("./middleware/ddos");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const healthRoutes = require("./routes/health");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(cors({
  origin: env.allowedOrigins.includes("*") ? true : env.allowedOrigins,
  exposedHeaders: ["X-Request-ID", "X-API-Version", "ETag", "Retry-After"]
}));

app.use(compression({ level: 6, threshold: 1024 }));
app.use(requestId());
app.use(express.json({ limit: "512kb" }));
app.use(express.urlencoded({ extended: false, limit: "256kb" }));
// Extended query parsing turns ?q[]=x into an array; handlers calling
// .trim() on it 500'd. Every query value here is a plain string.
app.use("/api", (req, res, next) => {
  for (const v of Object.values(req.query)) {
    if (typeof v !== "string") {
      return res.status(400).json({
        status: false,
        error: { code: "BAD_REQUEST", message: "Query parameters must be plain string values.", requestId: req.id }
      });
    }
  }
  next();
});
app.use(apiVersion());
app.use(pinoHttp({
  logger,
  genReqId: (req) => req.id,
  autoLogging: { ignore: (req) => req.url === "/health/live" }
}));

app.use(metrics.httpMiddleware);
app.use(ddos());
app.use(contentNegotiation());
app.use(etag());

app.use("/health", healthRoutes);

app.use(express.static(path.join(__dirname, "..", "public"), {
  extensions: ["html"],
  setHeaders: (res) => res.setHeader("Cache-Control", "public, max-age=3600")
}));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.rateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      status: false,
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Slow down.",
        requestId: req.id
      }
    });
  }
});

app.use("/api", limiter);
app.use("/api", cacheControl({ maxAge: 60, swr: 300 }));
app.use("/api", require("./routes/index")());

app.use(notFound);
app.use(errorHandler);

module.exports = app;
