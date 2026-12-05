"use strict";

function normalize(s) {
  return (s || "").toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ").trim();
}

function tokens(s) {
  return new Set(normalize(s).split(" ").filter((w) => w.length > 2));
}

function jaccard(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

function dedupe(items, threshold = 0.72) {
  const out = [];
  for (const item of items) {
    let dup = null;
    for (const kept of out) {
      if (jaccard(item.title, kept.title) >= threshold) { dup = kept; break; }
    }
    if (dup) {
      dup.duplicates = dup.duplicates || [];
      dup.duplicates.push({ title: item.title, link: item.link, source: item.source });
    } else {
      out.push({ ...item });
    }
  }
  return out;
}

module.exports = { dedupe, jaccard, normalize };
