"use strict";

const { Router } = require("express");
const scraper = require("../scraper/scraper");
const { trending } = require("../scraper/trending");

const router = Router();

function clamp(v, min, max, fb) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? fb : Math.min(max, Math.max(min, n));
}

router.get("/", async (req, res, next) => {
  try {
    const limit = clamp(req.query.limit, 1, 50, 20);
    const cat = scraper.CATEGORIES.includes(req.query.cat) ? req.query.cat : "top";
    const lang = req.query.lang;
    let items = await scraper.fetchAll(cat, 300);
    if (lang) items = items.filter((n) => n.source.lang === lang);

    res.json({
      status: true,
      category: cat,
      lang: lang || "all",
      topics: trending(items, limit)
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
