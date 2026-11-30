"use strict";

const { Router } = require("express");
const scraper = require("../scraper/scraper");
const textRank = require("../services/textRank");

const router = Router();

router.get("/feed", async (req, res, next) => {
  try {
    const lang = req.query.lang === "bn" ? "bn" : "en";
    const items = await scraper.fetchAll("top", 100);

    const filtered = items.filter((n) => n.source.lang === lang).slice(0, 20);

    const compact = filtered.map((n) => ({
      id: Buffer.from(n.link).toString("base64").slice(0, 16),
      t: n.title,
      d: n.description ? textRank.summarize(n.description, { sentences: 1 }) : null,
      i: n.image,
      s: n.source.name,
      ts: n.pubDate ? new Date(n.pubDate).getTime() : null,
      u: n.link
    }));

    res.json({ status: true, lang, count: compact.length, items: compact });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
