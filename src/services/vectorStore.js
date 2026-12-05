"use strict";

const embeddings = require("./embeddings");

const STORE = new Map();
const MAX_VECTORS = 5000;

function add(item) {
  const id = Buffer.from(item.link).toString("base64").slice(0, 40);
  if (STORE.has(id)) return;
  const vec = embeddings.embed(`${item.title || ""} ${item.description || ""}`);
  STORE.set(id, {
    id,
    link: item.link,
    title: item.title,
    description: item.description,
    source: item.source,
    pubDate: item.pubDate,
    vector: vec
  });
  if (STORE.size > MAX_VECTORS) STORE.delete(STORE.keys().next().value);
}

function search(query, topK = 10, filterFn = null) {
  const qv = embeddings.embed(query);
  const results = [];
  for (const entry of STORE.values()) {
    if (filterFn && !filterFn(entry)) continue;
    const score = embeddings.cosine(qv, entry.vector);
    if (score > 0.1) results.push({ entry, score });
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, topK).map((r) => ({
    link: r.entry.link,
    title: r.entry.title,
    description: r.entry.description,
    source: r.entry.source,
    pubDate: r.entry.pubDate,
    similarity: Math.round(r.score * 100) / 100
  }));
}

function addBatch(items) {
  for (const i of items) add(i);
}

function stats() {
  return { available: true, vectors: STORE.size, dims: embeddings.DIMS };
}

module.exports = { add, addBatch, search, stats };
