"use strict";

const { Router } = require("express");
const scraper = require("../scraper/scraper");

const router = Router();

const ALLOWED = ["top", "bangladesh", "sports", "tech", "international"];

router.get("/home", async (req, res, next) => {
  try {
    const cats = String(req.query.cats || "top,sports,tech")
      .split(",")
      .map((s) => s.trim())
      .filter((c) => ALLOWED.includes(c))
      .slice(0, 5);

    if (!cats.length) cats.push("top");

    const results = await Promise.all(
      cats.map(async (cat) => {
        const items = await scraper.fetchAll(cat, 20);
        return {
          category: cat,
          items: items.slice(0, 10).map((n) => ({
            title: n.title,
            link: n.link,
            image: n.image,
            pubDate: n.pubDate,
            source: n.source.name
          }))
        };
      })
    );

    res.json({ status: true, total_categories: results.length, sections: results });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
