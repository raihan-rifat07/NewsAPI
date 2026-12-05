"use strict";

const { Router } = require("express");
const searchIndex = require("../services/search");
const { err } = require("../lib/errors");

const router = Router();

function clamp(v, min, max, fb) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? fb : Math.min(max, Math.max(min, n));
}

router.get("/", async (req, res, next) => {
  try {
    const { q, cat, lang, source, limit: lStr = "30", page: pStr = "1" } = req.query;
    if (!q || q.trim().length < 2) return next(err.validation("Query must be at least 2 characters"));

    const limit = clamp(lStr, 1, 100, 30);
    const page = clamp(pStr, 1, 100, 1);

    let result = searchIndex.search(q.trim(), {
      category: cat,
      lang,
      source,
      limit: limit * page
    });

    if (!result.total) {
      // Index is empty until the first cron refresh — fall back to a live
      // fetch so search works on a fresh boot instead of returning 0 hits.
      const scraper = require("../scraper/scraper");
      const live = await scraper.search(q.trim(), limit * page);
      const filtered = live.filter((n) => (!cat || n.category === cat) && (!lang || n.source.lang === lang) && (!source || n.source.id === source));
      result = { total: filtered.length, hits: filtered.map((d) => ({ document: d, score: 1 })) };
    }

    const start = (page - 1) * limit;
    const sliced = result.hits.slice(start, start + limit);

    res.json({
      status: true,
      query: q.trim(),
      total: result.total,
      page,
      limit,
      hits: sliced.map((h) => ({
        title: h.document.title,
        link: h.document.link,
        description: h.document.description,
        image: h.document.image,
        category: h.document.category,
        pubDate: h.document.pubDate,
        source: h.document.source,
        score: h.score
      }))
    });
  } catch (e) {
    next(e);
  }
});

router.get("/suggest", (req, res) => {
  const { q, limit: lStr = "8" } = req.query;
  if (!q || q.length < 1) return res.json({ status: true, suggestions: [] });
  const limit = clamp(lStr, 1, 20, 8);
  const suggestions = searchIndex.suggest(q, limit);
  res.json({ status: true, prefix: q, total: suggestions.length, suggestions });
});

router.get("/stats", (req, res) => {
  res.json({ status: true, ...searchIndex.stats() });
});

module.exports = router;
