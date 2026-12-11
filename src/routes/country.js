"use strict";

const { Router } = require("express");
const scraper = require("../scraper/scraper");

const router = Router();

const COUNTRY_SOURCES = {
  bd: ["prothomalo", "dailystar", "bdnews24", "dhakatribune", "tbs", "newage", "jugantor", "kalerkantho", "samakal", "ittefaq", "bangladeshpratidin", "dhakapost"],
  in: ["anandabazar", "ndtv", "toi", "thehindu", "espncricinfo"],
  uk: ["bbcnews", "bbcworld", "guardian"],
  us: ["cnn", "techcrunch"],
  global: ["bbcbengali", "bbcnews", "bbcworld", "aljazeera", "guardian", "cnn", "dwnews", "techcrunch"]
};

router.get("/:code", async (req, res, next) => {
  try {
    const code = String(req.params.code).toLowerCase();
    const sources = Object.hasOwn(COUNTRY_SOURCES, code) ? COUNTRY_SOURCES[code] : null;

    if (!sources) {
      return res.status(404).json({
        status: false,
        error: {
          code: "COUNTRY_NOT_FOUND",
          message: `Country ${code} not supported`,
          available: Object.keys(COUNTRY_SOURCES)
        }
      });
    }

    const all = await scraper.fetchAll("top", 300);
    const filtered = all.filter((n) => sources.includes(n.source.id));

    res.json({
      status: true,
      country: code,
      sources: sources.length,
      total: filtered.length,
      news: filtered.slice(0, 30)
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
