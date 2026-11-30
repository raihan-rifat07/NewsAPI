"use strict";

const { Router } = require("express");
const webhook = require("../services/webhook");
const { err } = require("../lib/errors");

const router = Router();

router.get("/", (req, res) => {
  res.json({ status: true, total: webhook.list().length, webhooks: webhook.list() });
});

router.get("/dlq", (req, res) => {
  res.json({ status: true, total: webhook.dlq().length, items: webhook.dlq() });
});

router.delete("/dlq", (req, res) => {
  webhook.clearDlq();
  res.json({ status: true, cleared: true });
});

router.get("/:id", (req, res, next) => {
  const sub = webhook.get(req.params.id);
  if (!sub) return next(err.notFound("Webhook not found"));
  res.json({ status: true, webhook: sub });
});

router.post("/", (req, res, next) => {
  try {
    const sub = webhook.register(req.body || {});
    res.json({ status: true, webhook: sub });
  } catch (e) {
    next(err.validation(e.message));
  }
});

router.delete("/:id", (req, res, next) => {
  const removed = webhook.unregister(req.params.id);
  if (!removed) return next(err.notFound("Webhook not found"));
  res.json({ status: true, deleted: req.params.id });
});

module.exports = router;
