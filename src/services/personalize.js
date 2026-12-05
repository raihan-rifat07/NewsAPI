"use strict";

const WEIGHTS = {
  exactSource: 20,
  exactCategory: 15,
  languageMatch: 10,
  keywordMatch: 5,
  recency: 25,
  duplicateBonus: 3
};

function recencyScore(pubDate) {
  if (!pubDate) return 0;
  const hours = (Date.now() - new Date(pubDate).getTime()) / 3600000;
  if (hours < 1) return WEIGHTS.recency;
  if (hours < 6) return WEIGHTS.recency * 0.85;
  if (hours < 24) return WEIGHTS.recency * 0.6;
  if (hours < 72) return WEIGHTS.recency * 0.3;
  return WEIGHTS.recency * 0.1;
}

function score(item, profile) {
  let total = recencyScore(item.pubDate);
  if (profile.sources && item.source && profile.sources.includes(item.source.id)) total += WEIGHTS.exactSource;
  if (profile.categories && profile.categories.includes(item.category)) total += WEIGHTS.exactCategory;
  if (profile.langs && item.source && profile.langs.includes(item.source.lang)) total += WEIGHTS.languageMatch;

  const text = `${item.title || ""} ${item.description || ""}`.toLowerCase();
  for (const kw of profile.keywords || []) {
    if (text.includes(kw.toLowerCase())) total += WEIGHTS.keywordMatch;
  }

  if (item.duplicates && item.duplicates.length) {
    total += WEIGHTS.duplicateBonus * Math.min(item.duplicates.length, 3);
  }

  return total;
}

function rank(items, profile) {
  if (!profile || !Object.keys(profile).length) return items;
  return items
    .map((item) => ({ item, score: score(item, profile) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => ({ ...x.item, personalScore: Math.round(x.score * 100) / 100 }));
}

function profileFromQuery(q) {
  const profile = { sources: [], categories: [], langs: [], keywords: [] };
  if (q.interest) profile.keywords = String(q.interest).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (q.sources) profile.sources = String(q.sources).split(",").map((s) => s.trim());
  if (q.categories) profile.categories = String(q.categories).split(",").map((s) => s.trim());
  if (q.langs) profile.langs = String(q.langs).split(",").map((s) => s.trim());
  return profile;
}

module.exports = { rank, score, profileFromQuery };
