"use strict";

const embeddings = require("./embeddings");

const DOCS = new Map();
const MAX = 3000;

function add(item) {
  const id = Buffer.from(item.link).toString("base64").slice(0, 40);
  if (DOCS.has(id)) return;
  DOCS.set(id, {
    id,
    link: item.link,
    title: item.title,
    image: item.image,
    source: item.source,
    pubDate: item.pubDate,
    vector: embeddings.embed(`${item.title || ""} ${item.description || ""}`)
  });
  if (DOCS.size > MAX) DOCS.delete(DOCS.keys().next().value);
}

function addBatch(items) {
  for (const i of items) add(i);
}

function findRelated(link, limit = 5) {
  const target = [...DOCS.values()].find((d) => d.link === link);
  if (!target) return [];

  const scored = [];
  for (const doc of DOCS.values()) {
    if (doc.link === link) continue;
    const score = embeddings.cosine(target.vector, doc.vector);
    if (score > 0.15) scored.push({ doc, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => ({
      title: x.doc.title,
      link: x.doc.link,
      image: x.doc.image,
      source: x.doc.source,
      pubDate: x.doc.pubDate,
      relevance: Math.round(x.score * 100) / 100
    }));
}

function stats() {
  return { documents: DOCS.size };
}

module.exports = { add, addBatch, findRelated, stats };
