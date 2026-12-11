"use strict";

const { normalize } = require("./dedupe");

const STOP = new Set([
  "the","a","an","and","or","of","in","on","to","for","with","is","are","was",
  "were","be","been","at","by","this","that","from","as","it","its","said",
  "says","has","have","had","but","not","after","over","into","their","they",
  "will","would","can","could","about","more","than","also","other","new","how",
  "why","what","when","where","who","which","all","one","two","three","you",
  "your","our","we","us","him","her","she","he","out","see","app","get","set","day",
  "week","year","first","last","back","now","just","like","make","made","take","know"
]);

function trending(articles, topN = 20) {
  const counts = new Map();
  for (const a of articles) {
    const text = normalize(a.title || "");
    for (const w of text.split(" ")) {
      if (w.length < 3 || STOP.has(w)) continue;
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word, count]) => ({ word, count }));
}

module.exports = { trending };
