"use strict";

const env = require("../config/env");
const cache = require("../lib/cache");
const logger = require("../lib/logger");

const memory = new Map();
const WINDOW_MS = 1000;

function trackMemory(ip, now) {
  const e = memory.get(ip) || { start: now, count: 0, bannedUntil: 0 };
  if (now - e.start > WINDOW_MS) {
    e.start = now;
    e.count = 0;
  }
  e.count++;
  memory.set(ip, e);
  if (memory.size > 20000) memory.clear();
  return e;
}

module.exports = function ddos() {
  return async (req, res, next) => {
    const ip = req.ip || (req.connection && req.connection.remoteAddress) || "unknown";
    const now = Date.now();

    const banKey = `ddos:ban:${ip}`;
    const rateKey = `ddos:rate:${ip}`;

    const banned = await cache.get(banKey);
    if (banned) {
      res.setHeader("Retry-After", Math.ceil(env.ddosBanMs / 1000));
      return res.status(429).json({
        status: false,
        error: { code: "IP_BANNED", message: "Too many requests.", requestId: req.id }
      });
    }

    if (env.hasRedis() && cache.client) {
      try {
        const count = await cache.client.incr(rateKey);
        if (count === 1) await cache.client.pexpire(rateKey, WINDOW_MS);
        if (count > env.ddosMaxRps) {
          await cache.set(banKey, { bannedAt: now }, env.ddosBanMs);
          logger.warn({ ip, count }, "ip banned");
          return res.status(429).json({
            status: false,
            error: { code: "IP_BANNED", message: "Too many requests.", requestId: req.id }
          });
        }
      } catch {}
    } else {
      const e = trackMemory(ip, now);
      if (e.bannedUntil > now) {
        return res.status(429).json({
          status: false,
          error: { code: "IP_BANNED", message: "Too many requests.", requestId: req.id }
        });
      }
      if (e.count > env.ddosMaxRps) {
        e.bannedUntil = now + env.ddosBanMs;
        return res.status(429).json({
          status: false,
          error: { code: "IP_BANNED", message: "Too many requests.", requestId: req.id }
        });
      }
    }

    next();
  };
};
