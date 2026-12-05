"use strict";

const { Router } = require("express");
const { translate, SUPPORTED } = require("../scraper/translate");
const { err } = require("../lib/errors");

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { text, to = "en", from = "auto" } = req.query;
    if (!text) return next(err.validation("Missing text parameter"));
    if (!SUPPORTED.includes(to)) return next(err.validation(`Unsupported target: ${to}`, { supported: SUPPORTED }));

    const out = await translate(text, to, from);
    res.json({ status: true, from, to, original: text, translated: out });
  } catch (e) {
    next(err.upstream(e.message));
  }
});

module.exports = router;
