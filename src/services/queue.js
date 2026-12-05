"use strict";

const { EventEmitter } = require("events");
const logger = require("../lib/logger");
const metrics = require("./metrics");

class MemoryQueue extends EventEmitter {
  constructor(name) {
    super();
    this.name = name;
    this.jobs = [];
    this.running = false;
    this.concurrency = 3;
    this.active = 0;
    this.stats = { processed: 0, failed: 0, retried: 0 };
  }

  push(job, opts = {}) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      job,
      attempts: 0,
      maxAttempts: opts.maxAttempts || 5,
      delayMs: opts.delayMs || 0,
      addedAt: Date.now()
    };
    this.jobs.push(entry);
    this.process();
    return entry.id;
  }

  async process() {
    if (this.running) return;
    this.running = true;

    while (this.jobs.length > 0 || this.active > 0) {
      while (this.active < this.concurrency && this.jobs.length > 0) {
        const entry = this.jobs.shift();
        if (entry.delayMs > 0 && Date.now() - entry.addedAt < entry.delayMs) {
          this.jobs.push(entry);
          break;
        }
        this.runJob(entry);
      }
      await new Promise((r) => setTimeout(r, 50));
    }

    this.running = false;
  }

  async runJob(entry) {
    this.active++;
    entry.attempts++;

    try {
      const result = await entry.job();
      this.stats.processed++;
      metrics.queueEvents.inc({ event: this.name, status: "success" });
      this.emit("completed", { id: entry.id, result });
    } catch (err) {
      this.stats.failed++;
      metrics.queueEvents.inc({ event: this.name, status: "failed" });

      if (entry.attempts < entry.maxAttempts) {
        entry.delayMs = Math.min(1000 * Math.pow(2, entry.attempts), 30000);
        entry.addedAt = Date.now();
        this.jobs.push(entry);
        this.stats.retried++;
        logger.warn({ queue: this.name, id: entry.id, attempt: entry.attempts, err: err.message }, "job retry");
      } else {
        this.emit("failed", { id: entry.id, error: err });
        logger.error({ queue: this.name, id: entry.id, err: err.message }, "job failed permanently");
      }
    } finally {
      this.active--;
    }
  }

  size() {
    return this.jobs.length;
  }

  status() {
    return {
      name: this.name,
      pending: this.jobs.length,
      active: this.active,
      ...this.stats
    };
  }
}

const fetchQueue = new MemoryQueue("fetch");
const enrichQueue = new MemoryQueue("enrich");
const webhookQueue = new MemoryQueue("webhook");

module.exports = { fetchQueue, enrichQueue, webhookQueue };
