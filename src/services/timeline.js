"use strict";

const { normalize } = require("../scraper/dedupe");

const CLUSTERS = new Map();
const MAX_CLUSTERS = 1000;

function signature(title) {
  return normalize(title)
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .sort()
    .slice(0, 6)
    .join("-");
}

function register(item) {
  const sig = signature(item.title || "");
  if (!sig) return;

  if (!CLUSTERS.has(sig)) {
    CLUSTERS.set(sig, []);
    if (CLUSTERS.size > MAX_CLUSTERS) CLUSTERS.delete(CLUSTERS.keys().next().value);
  }

  const bucket = CLUSTERS.get(sig);
  if (bucket.some((e) => e.link === item.link)) return;

  bucket.push({
    link: item.link,
    title: item.title,
    source: item.source,
    image: item.image,
    pubDate: item.pubDate,
    description: item.description
  });

  bucket.sort((a, b) => new Date(b.pubDate || 0) - new Date(a.pubDate || 0));
  if (bucket.length > 30) bucket.pop();
}

function getTimeline(link) {
  for (const [, bucket] of CLUSTERS) {
    const found = bucket.find((e) => e.link === link);
    if (found) {
      return {
        count: bucket.length,
        events: bucket.map((e, i) => ({
          order: i + 1,
          title: e.title,
          link: e.link,
          source: (e.source && e.source.name) || "Unknown",
          image: e.image,
          pubDate: e.pubDate
        }))
      };
    }
  }
  return null;
}

function registerBatch(items) {
  for (const i of items) register(i);
}

function stats() {
  return { clusters: CLUSTERS.size };
}

module.exports = { register, registerBatch, getTimeline, signature, stats };
