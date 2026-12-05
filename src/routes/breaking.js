"use strict";

// GET /api/breaking — stories published in the last 60 minutes (default),
// across all sources. "Breaking" here means fresh, not editorially flagged.
const { Router } = require("express");
const scraper = require("../scraper/scraper");

const router = Router();

function clamp(v, min, max, fb) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? fb : Math.min(max, Math.max(min, n));
}

router.get("/", async (req, res, next) => {
  try {
    const minutes = clamp(req.query.minutes, 5, 1440, 60);
    const limit = clamp(req.query.limit, 1, 100, 30);
    const cutoff = Date.now() - minutes * 60000;
    const items = await scraper.fetchAll("top", 300);
    const fresh = items.filter((n) => n.pubDate && new Date(n.pubDate).getTime() >= cutoff).slice(0, limit);
    res.json({ status: true, minutes, total: fresh.length, news: fresh });
  } catch (e) { next(e); }
});

module.exports = router;
