"use strict";

const { Router } = require("express");
const versioned = require("./versioned");
const newsV1 = require("./news.v1");
const newsV2 = require("./news.v2");
const scraper = require("../scraper/scraper");
const related = require("../services/related");
const timeline = require("../services/timeline");
const bias = require("../services/bias");
const entity = require("../services/entity");
const personalize = require("../services/personalize");
const { err } = require("../lib/errors");

const router = Router();

versioned.register("v1", newsV1, { releasedAt: "2025-01-01" });
versioned.register("v2", newsV2, { releasedAt: "2025-02-01" });
versioned.setDefault("v1");

router.get("/v1/news", versioned.middleware("v1"), newsV1);
router.get("/v2/news", versioned.middleware("v2"), newsV2);

router.get("/news", (req, res, next) => {
  const info = versioned.getDefault();
  req.apiVersion = versioned.defaultVersion;
  res.setHeader("API-Version", versioned.defaultVersion);
  return info.handler(req, res, next);
});

router.get("/versions", (req, res) => {
  res.json({
    status: true,
    default: versioned.defaultVersion,
    versions: versioned.list()
  });
});

// These endpoints were listed in the README but never existed — the UI
// calls /news/related and got a 404. They now work, backed by the
// services that were already in the repo (related/timeline/bias/entity/
// personalize) plus a live-fetch fallback so they answer even before
// the first cron refresh populates the in-memory stores.
async function ensureIndexed() {
  if (!related.stats().documents) {
    const items = await scraper.fetchAll("top", 200);
    related.addBatch(items);
    timeline.registerBatch(items);
    const searchIndex = require("../services/search");
    const vectorStore = require("../services/vectorStore");
    searchIndex.addBatch(items);
    vectorStore.addBatch(items);
  }
}

router.get("/news/related", async (req, res, next) => {
  try {
    const { link, limit: lStr = "5" } = req.query;
    if (!link) return next(err.validation("Missing link parameter"));
    await ensureIndexed();
    const limit = Math.min(20, Math.max(1, parseInt(lStr, 10) || 5));
    let rel = related.findRelated(link, limit);
    if (!rel.length) {
      // Fallback: fresh stories sharing a significant word with the title.
      const items = await scraper.fetchAll("top", 200);
      const words = new Set(link && (await scraper.fetchAll("top", 200)).find((n) => n.link === link)?.title.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 4) || []);
      rel = items.filter((n) => n.link !== link && n.title.toLowerCase().split(/\s+/).some((w) => words.has(w.replace(/[^a-z]/g, "")))).slice(0, limit)
        .map((n) => ({ title: n.title, link: n.link, image: n.image, source: n.source, pubDate: n.pubDate, relevance: 0 }));
    }
    res.json({ status: true, link, total: rel.length, related: rel });
  } catch (e) { next(e); }
});

router.get("/news/timeline", async (req, res, next) => {
  try {
    const { link } = req.query;
    if (!link) return next(err.validation("Missing link parameter"));
    await ensureIndexed();
    const tl = timeline.getTimeline(link);
    if (!tl) return res.json({ status: true, link, count: 0, events: [] });
    res.json({ status: true, link, ...tl });
  } catch (e) { next(e); }
});

router.get("/news/analysis", async (req, res, next) => {
  try {
    const { link, cat = "top", limit: lStr = "10" } = req.query;
    const limit = Math.min(50, Math.max(1, parseInt(lStr, 10) || 10));
    let items;
    if (link) {
      const all = await scraper.fetchAll(cat, 300);
      items = all.filter((n) => n.link === link);
      if (!items.length) return next(err.badRequest("Article not found in the current feed — try without link, or refresh first"));
    } else {
      items = (await scraper.fetchAll(cat, 300)).slice(0, limit);
    }
    res.json({ status: true, total: items.length, analysis: bias.analyzeBatch(items).map((n) => ({ title: n.title, link: n.link, source: n.source, analysis: n.analysis })) });
  } catch (e) { next(e); }
});

router.get("/news/entities", async (req, res, next) => {
  try {
    const { cat = "top", limit: lStr = "10" } = req.query;
    const limit = Math.min(50, Math.max(1, parseInt(lStr, 10) || 10));
    const items = (await scraper.fetchAll(cat, 300)).slice(0, limit);
    res.json({ status: true, total: items.length, news: entity.extractBatch(items) });
  } catch (e) { next(e); }
});

router.get("/news/for-you", async (req, res, next) => {
  try {
    const { limit: lStr = "30" } = req.query;
    const limit = Math.min(100, Math.max(1, parseInt(lStr, 10) || 30));
    const profile = personalize.profileFromQuery(req.query);
    const items = await scraper.fetchAll(req.query.cat || "top", 300);
    const ranked = personalize.rank(items, profile);
    res.json({ status: true, profile, total: ranked.length, news: ranked.slice(0, limit) });
  } catch (e) { next(e); }
});

router.get("/news/sources", (req, res) => {
  const sources = Object.entries(scraper.FEEDS).map(([id, s]) => ({
    id,
    name: s.name,
    nameLocal: s.nameLocal || null,
    lang: s.lang,
    flag: s.flag,
    color: s.color,
    categories: Object.keys(s.rss)
  }));
  res.json({ status: true, total: sources.length, sources });
});

module.exports = router;
