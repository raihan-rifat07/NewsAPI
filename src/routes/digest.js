"use strict";

const { Router } = require("express");
const scraper = require("../scraper/scraper");
const textRank = require("../services/textRank");

const router = Router();

router.get("/daily", async (req, res, next) => {
  try {
    const topic = req.query.topic || "top";
    const items = topic === "top"
      ? await scraper.fetchAll("top", 200)
      : await scraper.search(topic, 200);

    const ranked = items
      .filter((n) => n.pubDate)
      .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
      .slice(0, 10);

    const digest = ranked.map((n, i) => ({
      rank: i + 1,
      title: n.title,
      summary: textRank.summarize(n.description || n.title, { sentences: 2 }),
      link: n.link,
      source: n.source.name,
      pubDate: n.pubDate
    }));

    res.json({
      status: true,
      topic,
      date: new Date().toISOString().slice(0, 10),
      count: digest.length,
      digest
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
