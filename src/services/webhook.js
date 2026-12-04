"use strict";

const { randomUUID, createHmac, timingSafeEqual } = require("crypto");
const logger = require("../lib/logger");
const metrics = require("./metrics");
const { assertPublicUrl, postValidatedUrl } = require("./fetchValidatedUrl");

const SUBS = new Map();
const DLQ = [];
const DLQ_MAX = 200;
const MAX_ATTEMPTS = 5;

function sign(payload, secret) {
  if (!secret) return null;
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function verify(body, signature, secret) {
  if (!signature || !secret) return false;
  const expected = sign(body, secret);
  if (!expected) return false;
  try {
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(signature, "hex"));
  } catch {
    return false;
  }
}

// N-3: register is now async — the target URL is resolved and checked
// BEFORE it is stored, so a private/loopback/link-local target
// (e.g. http://169.254.169.254/latest/meta-data/) can never be registered.
// Admin-key auth lives in src/routes/webhooks.js; this is the second layer
// (defence in depth) and also protects delivery if a sub was created
// before this fix. Existing subs are in-memory only and lost on restart,
// so no persisted subscription breaks; dispatch of already-registered
// public URLs is unchanged.
async function register({ url, events = ["news"], secret = null, filter = {} }) {
  if (!url || !/^https?:\/\/[^\s]+/i.test(url)) {
    throw new Error("Invalid webhook URL");
  }
  await assertPublicUrl(url);

  const id = randomUUID();
  const sub = {
    id,
    url,
    events,
    secret,
    filter,
    active: true,
    attempts: 0,
    delivered: 0,
    failed: 0,
    createdAt: new Date().toISOString()
  };
  SUBS.set(id, sub);
  logger.info({ id, url }, "webhook registered");
  return sub;
}

function unregister(id) {
  return SUBS.delete(id);
}

function list() {
  return [...SUBS.values()].map((s) => ({
    id: s.id,
    url: s.url,
    events: s.events,
    active: s.active,
    delivered: s.delivered,
    failed: s.failed,
    createdAt: s.createdAt
  }));
}

function get(id) {
  return SUBS.get(id) || null;
}

async function deliver(sub, event, payload) {
  const body = JSON.stringify({ event, payload, ts: Date.now(), webhookId: sub.id });

  const headers = {
    "Content-Type": "application/json",
    "X-NewsAPI-Event": event,
    "X-NewsAPI-Delivery": randomUUID(),
    "X-NewsAPI-Attempt": String(sub.attempts + 1)
  };

  if (sub.secret) headers["X-NewsAPI-Signature"] = `sha256=${sign(body, sub.secret)}`;

  try {
    // N-3: was axios.post(sub.url) — followed redirects blindly and never
    // re-validated the target, so a registered URL (or one whose DNS
    // changed after registration) could point the server at an internal
    // address on every 5-min dispatch. postValidatedUrl re-resolves and
    // blocks private IPs on every delivery and follows NO redirects.
    const res = await postValidatedUrl(sub.url, body, headers, { timeout: 8000 });
    if (res.status >= 200 && res.status < 300) return { ok: true, status: res.status };
    return { ok: false, status: res.status, error: `Webhook returned ${res.status}` };
  } catch (e) {
    return { ok: false, status: undefined, error: e.message };
  }
}

async function dispatch(event, payload) {
  const targets = [...SUBS.values()].filter((s) => s.active && s.events.includes(event));
  if (!targets.length) return;

  await Promise.allSettled(targets.map(async (sub) => {
    let lastError = null;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      if (attempt > 0) {
        await new Promise((r) => setTimeout(r, Math.min(1000 * Math.pow(2, attempt - 1), 30000)));
      }

      const result = await deliver(sub, event, payload);

      if (result.ok) {
        sub.delivered++;
        sub.attempts = 0;
        metrics.webhookDeliveries.inc({ status: "success" });
        logger.info({ id: sub.id, event, status: result.status }, "webhook delivered");
        return;
      }

      lastError = result.error;
      sub.attempts++;
      metrics.webhookDeliveries.inc({ status: "failed" });

      if (result.status && result.status >= 400 && result.status < 500 && result.status !== 429) break;
    }

    sub.failed++;
    DLQ.push({
      webhookId: sub.id,
      url: sub.url,
      event,
      payload,
      error: lastError,
      attempts: sub.attempts,
      ts: new Date().toISOString()
    });
    if (DLQ.length > DLQ_MAX) DLQ.shift();
    logger.error({ id: sub.id, attempts: sub.attempts }, "webhook moved to DLQ");
  }));
}

function dlq() {
  return [...DLQ];
}

function clearDlq() {
  DLQ.length = 0;
}

module.exports = { register, unregister, list, get, dispatch, dlq, clearDlq, sign, verify };
