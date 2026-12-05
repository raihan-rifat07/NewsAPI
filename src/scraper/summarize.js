"use strict";

const { normalize } = require("./dedupe");

function summarize(text, sentences = 2) {
  if (!text || text.length < 40) return text || "";
  const sents = text.split(/(?<=[.!?।])\s+/).map((s) => s.trim()).filter((s) => s.length > 15);
  if (sents.length <= sentences) return text;

  const freq = new Map();
  for (const s of sents) {
    for (const w of normalize(s).split(" ")) {
      if (w.length < 3) continue;
      freq.set(w, (freq.get(w) || 0) + 1);
    }
  }

  const scored = sents.map((s, i) => {
    let score = 0;
    const ws = normalize(s).split(" ");
    for (const w of ws) score += freq.get(w) || 0;
    return { s, i, score: score / Math.max(1, ws.length) };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, sentences)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s)
    .join(" ");
}

module.exports = { summarize };
