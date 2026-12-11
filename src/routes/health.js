"use strict";

const { Router } = require("express");
const cache = require("../lib/cache");
const metrics = require("../services/metrics");
const queue = require("../services/queue");
const searchIndex = require("../services/search");
const vectorStore = require("../services/vectorStore");
const sse = require("../services/sse");

const router = Router();
const bootTime = Date.now();

router.get("/live", (req, res) => {
  res.json({
    status: true,
    alive: true,
    uptime_s: Math.floor((Date.now() - bootTime) / 1000),
    requestId: req.id
  });
});

router.get("/ready", async (req, res) => {
  const checks = {
    cache: (await cache.stats()).driver,
    search: searchIndex.stats().documents,
    vectors: vectorStore.stats().vectors,
    sse_clients: sse.stats().clients
  };
  res.json({ status: true, ready: true, checks, requestId: req.id });
});

router.get("/startup", (req, res) => {
  res.json({
    status: true,
    startedAt: new Date(bootTime).toISOString(),
    version: "4.0.1",
    requestId: req.id
  });
});

router.get("/metrics", metrics.metricsHandler);

router.get("/queues", (req, res) => {
  res.json({
    status: true,
    queues: [
      queue.fetchQueue.status(),
      queue.enrichQueue.status(),
      queue.webhookQueue.status()
    ]
  });
});

module.exports = router;
