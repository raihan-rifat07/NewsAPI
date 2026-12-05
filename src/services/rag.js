"use strict";

const vectorStore = require("./vectorStore");
const textRank = require("./textRank");
const searchIndex = require("./search");

async function ask(question, opts = {}) {
  const { lang = null, topK = 8 } = opts;

  const filter = lang ? (e) => e.source && e.source.lang === lang : null;
  let context = vectorStore.search(question, topK, filter);

  if (!context.length) {
    const res = searchIndex.search(question, { limit: topK });
    context = res.hits.map((h) => ({
      link: h.document.link,
      title: h.document.title,
      description: h.document.description,
      source: h.document.source,
      pubDate: h.document.pubDate,
      similarity: h.score
    }));
  }

  if (!context.length) {
    return {
      question,
      answer: "No relevant articles were found for your question.",
      context: [],
      sources_count: 0
    };
  }

  const merged = context.map((c) => `${c.title}. ${c.description || ""}`.trim()).join(" ");
  const answer = textRank.summarize(merged, { sentences: 3 });

  return {
    question,
    answer,
    context: context.slice(0, 5),
    sources_count: context.length
  };
}

module.exports = { ask };
