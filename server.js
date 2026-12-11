"use strict";

const http = require("http");
const cron = require("node-cron");

const app = require("./src/app");
const logger = require("./src/lib/logger");
const env = require("./src/config/env");
const telemetry = require("./src/lib/telemetry");
const scraper = require("./src/scraper/scraper");
const searchIndex = require("./src/services/search");
const vectorStore = require("./src/services/vectorStore");
const related = require("./src/services/related");
const timeline = require("./src/services/timeline");
const sse = require("./src/services/sse");
const webhook = require("./src/services/webhook");
const queue = require("./src/services/queue");

const server = http.createServer(app);

// Socket.IO — the UI's live pill calls io() and listens for "news".
// Previously no Socket.IO server was ever attached, so the pill never
// lit up. Now refreshes broadcast here (SSE on /api/stream still works).
const { Server: SocketServer } = require("socket.io");
const io = new SocketServer(server, { cors: { origin: "*" } });
io.on("connection", (socket) => { socket.emit("hello", { version: "4.0.1" }); });

async function refresh() {
  try {
    const items = await scraper.fetchAll("top", 300, { bypass: true });
    const fresh = items.slice(0, 100);

    if (fresh.length) {
      searchIndex.addBatch(fresh);
      vectorStore.addBatch(fresh);
      related.addBatch(fresh);
      timeline.registerBatch(fresh);

      sse.broadcast("news", { count: fresh.length, ts: Date.now() });
      io.emit("news", { count: fresh.length, ts: Date.now() });

      queue.webhookQueue.push(async () => {
        await webhook.dispatch("news", { count: fresh.length, items: fresh.slice(0, 25) });
      });

      logger.info({ count: fresh.length }, "refresh complete");
    }
  } catch (e) {
    logger.error({ err: e.message }, "refresh failed");
  }
}

async function bootstrap() {
  await telemetry.start();

  if (env.hasRedis()) {
    logger.info({ module: "redis" }, "enabled");
  } else {
    logger.info("redis disabled — using memory cache");
  }

  cron.schedule("*/5 * * * *", refresh);
  logger.info("cron scheduled");

  setTimeout(refresh, 3000);

  server.on("error", (e) => {
    logger.error({ err: e.message }, "server failed to start");
    process.exit(1);
  });
  server.listen(env.port, () => {
    logger.info({ port: env.port, version: "4.0.1" }, "NewsAPI started");
  });
}

async function shutdown(signal) {
  logger.info({ signal }, "shutting down");
  server.close(async () => {
    await telemetry.shutdown();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("uncaughtException", (e) => {
  logger.error({ err: e.message, stack: e.stack }, "uncaught exception");
});

process.on("unhandledRejection", (e) => {
  logger.error({ err: e && e.message }, "unhandled rejection");
});

bootstrap();

module.exports = server;
