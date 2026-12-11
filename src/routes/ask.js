"use strict";

const { Router } = require("express");
const rag = require("../services/rag");
const { err } = require("../lib/errors");

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { q, lang, topK } = req.query;
    if (!q || q.trim().length < 3) return next(err.validation("Question must be at least 3 characters"));
    const k = Math.min(20, Math.max(1, parseInt(topK, 10) || 8));
    const result = await rag.ask(q.trim(), { lang, topK: k });
    res.json({ status: true, ...result });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { question, lang, topK } = req.body || {};
    if (typeof question !== "string" || question.trim().length < 3) {
      return next(err.validation("Question must be at least 3 characters"));
    }
    const k = Math.min(20, Math.max(1, parseInt(topK, 10) || 8));
    const result = await rag.ask(question.trim(), { lang, topK: k });
    res.json({ status: true, ...result });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
