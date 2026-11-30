"use strict";

const { normalize } = require("../scraper/dedupe");

const INDEX = new Map();
const DOCS = new Map();
const MAX_DOCS = 5000;

function tokenize(text) {
  const t = normalize(text || "");
  return t.split(/\s+/).filter((w) => w.length >= 2);
}

function docId(link) {
  return Buffer.from(link).toString("base64").slice(0, 40);
}

function addDocument(item) {
  const id = docId(item.link);
  if (DOCS.has(id)) return false;

  const text = `${item.title || ""} ${item.description || ""}`.trim();
  const tokens = tokenize(text);

  const doc = {
    id,
    title: item.title,
    link: item.link,
    description: item.description,
    image: item.image,
    pubDate: item.pubDate,
    category: item.category || item.autoCategory || "",
    source: item.source,
    tokens: tokens.length
  };

  DOCS.set(id, doc);

  for (const t of new Set(tokens)) {
    if (!INDEX.has(t)) INDEX.set(t, new Set());
    INDEX.get(t).add(id);
  }

  if (DOCS.size > MAX_DOCS) {
    const oldest = DOCS.keys().next().value;
    removeDocument(oldest);
  }

  return true;
}

function removeDocument(id) {
  const doc = DOCS.get(id);
  if (!doc) return;
  for (const t of new Set(tokenize(`${doc.title} ${doc.description || ""}`))) {
    const set = INDEX.get(t);
    if (set) {
      set.delete(id);
      if (set.size === 0) INDEX.delete(t);
    }
  }
  DOCS.delete(id);
}

function scoreDoc(id, queryTokens) {
  const doc = DOCS.get(id);
  if (!doc) return 0;
  const docTokens = tokenize(`${doc.title} ${doc.description || ""}`);
  const docSet = new Set(docTokens);

  let score = 0;
  for (const qt of queryTokens) {
    if (docSet.has(qt)) score += 1;
    else {
      for (const dt of docSet) {
        if (dt.includes(qt) || qt.includes(dt)) {
          score += 0.5;
          break;
        }
      }
    }
  }

  const ageHours = doc.pubDate ? (Date.now() - new Date(doc.pubDate).getTime()) / 3600000 : 999;
  const recency = ageHours < 1 ? 1.5 : ageHours < 6 ? 1.2 : ageHours < 24 ? 1 : ageHours < 72 ? 0.7 : 0.4;

  return score * recency;
}

function search(q, opts = {}) {
  const { limit = 30, category, lang, source } = opts;
  const queryTokens = tokenize(q);

  if (!queryTokens.length) return { hits: [], total: 0 };

  const candidateIds = new Set();
  for (const qt of queryTokens) {
    const exact = INDEX.get(qt);
    if (exact) for (const id of exact) candidateIds.add(id);
    for (const [key, set] of INDEX) {
      if (key.includes(qt) || qt.includes(key)) {
        for (const id of set) candidateIds.add(id);
      }
    }
  }

  const results = [];
  for (const id of candidateIds) {
    const doc = DOCS.get(id);
    if (!doc) continue;
    if (category && doc.category !== category) continue;
    if (lang && doc.source && doc.source.lang !== lang) continue;
    if (source && doc.source && doc.source.id !== source) continue;
    const score = scoreDoc(id, queryTokens);
    if (score > 0) results.push({ doc, score });
  }

  results.sort((a, b) => b.score - a.score);

  const hits = results.slice(0, limit).map((r) => ({
    document: r.doc,
    score: Math.round(r.score * 100) / 100
  }));

  return { hits, total: results.length };
}

function suggest(prefix, limit = 8) {
  if (!prefix || prefix.length < 1) return [];
  const p = prefix.toLowerCase();
  const seen = new Set();
  const out = [];

  for (const [key, set] of INDEX) {
    if (key.startsWith(p)) {
      for (const id of set) {
        const doc = DOCS.get(id);
        if (doc && !seen.has(doc.link)) {
          seen.add(doc.link);
          out.push({ title: doc.title, link: doc.link, source: doc.source && doc.source.name });
          if (out.length >= limit) return out;
        }
      }
    }
  }
  return out;
}

function addBatch(items) {
  let added = 0;
  for (const item of items) if (addDocument(item)) added++;
  return added;
}

function stats() {
  return { available: true, documents: DOCS.size, terms: INDEX.size };
}

module.exports = { search, suggest, addDocument, addBatch, stats, DOCS };
