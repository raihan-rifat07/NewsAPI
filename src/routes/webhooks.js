"use strict";

// N-3: all /webhooks routes were unauthenticated — anyone could register
// an internal URL (e.g. http://169.254.169.254/...) and the server would
// POST news payloads to it every 5 min, and anyone could list/delete subs.
// Now every route requires the admin key (env WEBHOOK_ADMIN_KEY).
//
// - Key NOT set  -> 503 for every route (fail closed; the operator must
//   set WEBHOOK_ADMIN_KEY in the Render env). Registration is the only
//   thing that needs the key — dispatch of already-registered public
//   webhooks keeps working untouched (subs are in-memory, dispatch does
//   not go through this router).
// - Key set, missing/wrong -> 401.
// - Key set, correct -> allowed. Send it as X-Webhook-Admin-Key or
//   Authorization: Bearer <key>. Compared with timingSafeEqual.
const { Router } = require("express");
const { timingSafeEqual } = require("crypto");
const env = require("../config/env");
const webhook = require("../services/webhook");
const { err } = require("../lib/errors");

const router = Router();

function requireWebhookAdmin(req, res, next) {
  const configured = env.webhookAdminKey;
  if (!configured) {
    return next(err.unavailable("Webhook admin is not configured — set WEBHOOK_ADMIN_KEY"));
  }
  const supplied =
    req.get("X-Webhook-Admin-Key") ||
    (req.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(supplied || "");
  const b = Buffer.from(configured);
  const match = a.length === b.length && timingSafeEqual(a, b);
  if (!match) return next(err.unauthorized("Invalid webhook admin key"));
  return next();
}

router.use(requireWebhookAdmin);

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

router.post("/", async (req, res, next) => {
  try {
    // register() is async since the SSRF fix (DNS validation at register).
    // A private/reserved target is rejected here with 422.
    const sub = await webhook.register(req.body || {});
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
