"use strict";

const { Router } = require("express");
const rag = require("../services/rag");
const { err } = require("../lib/errors");

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { q, lang, topK } = req.query;
    if (!q || q.trim().length < 3) return next(err.validation("Question must be at least 3 characters"));
    const result = await rag.ask(q.trim(), { lang, topK: topK ? parseInt(topK, 10) : 8 });
    res.json({ status: true, ...result });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { question, lang, topK } = req.body || {};
    if (!question || question.trim().length < 3) {
      return next(err.validation("Question must be at least 3 characters"));
    }
    const result = await rag.ask(question.trim(), { lang, topK: topK || 8 });
    res.json({ status: true, ...result });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
