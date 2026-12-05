"use strict";

const { normalize } = require("../scraper/dedupe");

function splitSentences(text) {
  return String(text || "")
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
}

function tokenizeSet(s) {
  return new Set(normalize(s).split(/\s+/).filter((w) => w.length >= 3));
}

function similarity(a, b) {
  const A = tokenizeSet(a), B = tokenizeSet(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  const denom = Math.log(A.size + 1) + Math.log(B.size + 1);
  return inter / denom;
}

function summarize(text, options = {}) {
  const { sentences = 3, minLength = 60 } = options;
  if (!text || text.length < minLength) return text || "";

  const sents = splitSentences(text);
  if (sents.length <= sentences) return text;

  const n = sents.length;
  const matrix = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j) matrix[i][j] = similarity(sents[i], sents[j]);
    }
  }

  const outSum = matrix.map((row) => row.reduce((a, b) => a + b, 0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      matrix[i][j] = outSum[i] > 0 ? matrix[i][j] / outSum[i] : 0;
    }
  }

  let scores = new Array(n).fill(1 / n);
  const d = 0.85;

  for (let it = 0; it < 20; it++) {
    const next = new Array(n).fill((1 - d) / n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i !== j) next[i] += d * matrix[j][i] * scores[j];
      }
    }
    scores = next;
  }

  const ranked = scores
    .map((s, i) => ({ s, i }))
    .sort((a, b) => b.s - a.s)
    .slice(0, sentences)
    .sort((a, b) => a.i - b.i);

  return ranked.map((r) => sents[r.i]).join(" ");
}

module.exports = { summarize };
