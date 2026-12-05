"use strict";

const nlp = require("compromise");

const CACHE = new Map();
const CACHE_TTL = 30 * 60 * 1000;
const CACHE_MAX = 500;

const SKIP = new Set([
  "the","a","an","and","or","of","in","on","to","for","with","is","are","was",
  "were","be","been","at","by","this","that","from","as","it","its","said",
  "says","has","have","had","but","not","after","over","into","their","they",
  "will","would","can","could","about","more","than","also","other","new","how"
]);

function extract(text) {
  if (!text || typeof text !== "string") {
    return { people: [], places: [], organizations: [], topics: [] };
  }

  const key = text.slice(0, 200);
  const cached = CACHE.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;

  const doc = nlp(text);
  const result = {
    people: [...new Set(doc.people().out("array").filter((v) => v.length > 2))].slice(0, 10),
    places: [...new Set(doc.places().out("array").filter((v) => v.length > 2))].slice(0, 10),
    organizations: [...new Set(doc.organizations().out("array").filter((v) => v.length > 2))].slice(0, 10),
    topics: [...new Set(doc.topics().out("array").map((t) => t.toLowerCase()).filter((t) => t.length > 2 && !SKIP.has(t)))].slice(0, 15)
  };

  CACHE.set(key, { ts: Date.now(), data: result });
  if (CACHE.size > CACHE_MAX) CACHE.delete(CACHE.keys().next().value);
  return result;
}

function extractBatch(items) {
  return items.map((item) => ({
    ...item,
    entities: extract(`${item.title} ${item.description || ""}`)
  }));
}

module.exports = { extract, extractBatch };
