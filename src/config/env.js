"use strict";

const raw = process.env;

function str(key, fallback = "") {
  const v = raw[key];
  return v !== undefined && v !== "" ? v : fallback;
}

function num(key, fallback) {
  const v = raw[key];
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

module.exports = {
  node: str("NODE_ENV", "development"),
  port: num("PORT", 3000),
  logLevel: str("LOG_LEVEL", "info"),
  apiVersion: str("API_VERSION", "v1"),
  baseUrl: str("API_BASE_URL", ""),
  allowedOrigins: str("ALLOWED_ORIGINS", "*").split(",").map((s) => s.trim()).filter(Boolean),
  redisUrl: str("REDIS_URL", ""),
  webhookAdminKey: str("WEBHOOK_ADMIN_KEY", ""),
  cacheTtlMs: num("CACHE_TTL_MS", 300000),
  rateLimit: num("RATE_LIMIT", 120),
  ddosMaxRps: num("DDOS_MAX_RPS", 300),
  ddosBanMs: num("DDOS_BAN_MS", 300000),
  otelEndpoint: str("OTEL_EXPORTER_OTLP_ENDPOINT", ""),
  otelServiceName: str("OTEL_SERVICE_NAME", "newsapi"),
  hasRedis: () => !!str("REDIS_URL", ""),
  hasOtel: () => !!str("OTEL_EXPORTER_OTLP_ENDPOINT", "")
};
