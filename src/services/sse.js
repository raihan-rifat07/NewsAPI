"use strict";

const { Router } = require("express");
const logger = require("../lib/logger");

const clients = new Set();
let heartbeat = null;

function startHeartbeat() {
  if (heartbeat) return;
  heartbeat = setInterval(() => {
    const payload = `: ping ${Date.now()}\n\n`;
    for (const res of clients) {
      try { res.write(payload); }
      catch { clients.delete(res); }
    }
  }, 25000);
}

function handler(req, res) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (res.flushHeaders) res.flushHeaders();

  clients.add(res);
  startHeartbeat();

  res.write(`event: hello\ndata: ${JSON.stringify({ ts: Date.now(), clients: clients.size })}\n\n`);

  const ka = setInterval(() => {
    try { res.write(": ka\n\n"); } catch {}
  }, 15000);

  req.on("close", () => {
    clearInterval(ka);
    clients.delete(res);
    logger.info({ remaining: clients.size }, "sse closed");
  });
}

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    try { res.write(payload); }
    catch { clients.delete(res); }
  }
}

function stats() {
  return { clients: clients.size, active: clients.size > 0 };
}

function router() {
  const r = Router();
  r.get("/", handler);
  r.get("/status", (req, res) => res.json(stats()));
  return r;
}

module.exports = { router, handler, broadcast, stats };
