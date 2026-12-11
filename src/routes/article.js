"use strict";

// GET /api/article?url=... — full text of one article (title, paragraphs,
// author, publish date, hero image, embedded videos). Host allowlist in
// src/scraper/article.js — only configured news sources + YouTube/Vimeo.
const { Router } = require("express");
const { err } = require("../lib/errors");
const article = require("../scraper/article");

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { url, full } = req.query;
    if (!url) return next(err.validation("Missing url parameter"));
    let parsed;
    try { parsed = new URL(url); } catch { return next(err.badRequest("Invalid url parameter")); }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return next(err.badRequest("Invalid url parameter"));
    }
    const out = await article.fetchArticle(url);
    if (full !== "true") {
      // Default: paragraphs + metadata, without the giant joined text blob.
      const { text, ...rest } = out;
      return res.json({ status: true, ...rest });
    }
    res.json({ status: true, ...out });
  } catch (e) {
    if (/Host not allowed/.test(e.message)) return next(err.badRequest(e.message));
    // SSRF-guard errors carry their own status (400 blocked / 413 too
    // large) — pass them through instead of masking as 502.
    if (e && typeof e.statusCode === "number" && e.statusCode < 500) return next(err.badRequest(e.message));
    next(err.upstream(e.message));
  }
});

module.exports = router;
