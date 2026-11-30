"use strict";

const Redis = require("ioredis");
const env = require("../config/env");
const logger = require("./logger");
const metrics = require("../services/metrics");

class LRU {
  constructor(max) {
    this.map = new Map();
    this.max = max;
  }
  get(k) {
    const it = this.map.get(k);
    if (!it) return null;
    if (Date.now() > it.exp) {
      this.map.delete(k);
      return null;
    }
    this.map.delete(k);
    this.map.set(k, it);
    return it.value;
  }
  set(k, v, ttl) {
    if (this.map.has(k)) this.map.delete(k);
    this.map.set(k, { value: v, exp: Date.now() + ttl });
    if (this.map.size > this.max) this.map.delete(this.map.keys().next().value);
  }
  delete(k) { this.map.delete(k); }
  size() { return this.map.size; }
  clear() { this.map.clear(); }
}

const mem = new LRU(2000);

let redis = null;
let redisReady = false;

if (env.hasRedis()) {
  redis = new Redis(env.redisUrl, {
    lazyConnect: false,
    maxRetriesPerRequest: 2,
    enableOfflineQueue: true,
    retryStrategy: (times) => Math.min(times * 200, 3000)
  });
  redis.on("ready", () => {
    redisReady = true;
    logger.info({ module: "redis" }, "connected");
  });
  redis.on("error", (e) => {
    redisReady = false;
    logger.warn({ module: "redis", err: e.message }, "error");
  });
  redis.on("end", () => { redisReady = false; });
}

async function get(key) {
  if (redis && redisReady) {
    try {
      const v = await redis.get(key);
      if (v) {
        metrics.cacheHits.inc({ layer: "redis" });
        return JSON.parse(v);
      }
    } catch {}
  }
  const m = mem.get(key);
  if (m) {
    metrics.cacheHits.inc({ layer: "memory" });
    return m;
  }
  metrics.cacheMisses.inc({ layer: "all" });
  return null;
}

async function set(key, value, ttlMs = env.cacheTtlMs) {
  mem.set(key, value, ttlMs);
  if (redis && redisReady) {
    try {
      await redis.set(key, JSON.stringify(value), "PX", ttlMs);
    } catch {}
  }
}

async function del(key) {
  mem.delete(key);
  if (redis && redisReady) {
    try { await redis.del(key); } catch {}
  }
}

async function stats() {
  return {
    driver: redis && redisReady ? "redis+memory" : "memory",
    memory_size: mem.size(),
    redis_ready: redisReady,
    ttl_ms: env.cacheTtlMs
  };
}

async function ping() {
  if (!redis) return false;
  try {
    const res = await redis.ping();
    return res === "PONG";
  } catch {
    return false;
  }
}

module.exports = { get, set, del, stats, ping, mem };
