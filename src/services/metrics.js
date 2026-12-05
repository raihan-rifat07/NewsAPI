"use strict";

const client = require("prom-client");

const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry });

const httpDuration = new client.Histogram({
  name: "newsapi_http_request_duration_seconds",
  help: "HTTP request duration",
  labelNames: ["method", "route", "status"],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
  registers: [registry]
});

const httpTotal = new client.Counter({
  name: "newsapi_http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["method", "route", "status"],
  registers: [registry]
});

const sourceLatency = new client.Histogram({
  name: "newsapi_source_fetch_duration_seconds",
  help: "Source fetch duration",
  labelNames: ["source", "status"],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
  registers: [registry]
});

const cacheHits = new client.Counter({
  name: "newsapi_cache_hits_total",
  help: "Cache hits",
  labelNames: ["layer"],
  registers: [registry]
});

const cacheMisses = new client.Counter({
  name: "newsapi_cache_misses_total",
  help: "Cache misses",
  labelNames: ["layer"],
  registers: [registry]
});

const webhookDeliveries = new client.Counter({
  name: "newsapi_webhook_deliveries_total",
  help: "Webhook deliveries",
  labelNames: ["status"],
  registers: [registry]
});

const queueEvents = new client.Counter({
  name: "newsapi_queue_events_total",
  help: "Queue events",
  labelNames: ["event", "status"],
  registers: [registry]
});

function httpMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const seconds = Number(process.hrtime.bigint() - start) / 1e9;
    const route = (req.route && req.route.path) || req.path;
    const labels = { method: req.method, route, status: String(res.statusCode) };
    httpDuration.observe(labels, seconds);
    httpTotal.inc(labels);
  });
  next();
}

async function metricsHandler(req, res) {
  res.setHeader("Content-Type", registry.contentType);
  res.send(await registry.metrics());
}

module.exports = {
  registry,
  httpMiddleware,
  metricsHandler,
  httpTotal,
  httpDuration,
  sourceLatency,
  cacheHits,
  cacheMisses,
  webhookDeliveries,
  queueEvents
};
