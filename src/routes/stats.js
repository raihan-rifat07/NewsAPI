"use strict";

const { Router } = require("express");
const cache = require("../lib/cache");
const sse = require("../services/sse");
const webhook = require("../services/webhook");
const searchIndex = require("../services/search");
const vectorStore = require("../services/vectorStore");
const related = require("../services/related");
const timeline = require("../services/timeline");
const queue = require("../services/queue");
const scraper = require("../scraper/scraper");

const router = Router();

router.get("/", async (req, res) => {
  res.json({
    status: true,
    uptime_s: Math.floor(process.uptime()),
    memory: process.memoryUsage(),
    cache: await cache.stats(),
    realtime: sse.stats(),
    webhooks: webhook.list().length,
    sources: Object.keys(scraper.FEEDS).length,
    search: searchIndex.stats(),
    vectors: vectorStore.stats(),
    related: related.stats(),
    timeline: timeline.stats(),
    queues: [
      queue.fetchQueue.status(),
      queue.enrichQueue.status(),
      queue.webhookQueue.status()
    ]
  });
});

module.exports = router;
