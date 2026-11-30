"use strict";

const SOURCE_RATINGS = {
  bbcbengali: { bias: "center", reliability: 0.92 },
  voabangla: { bias: "center", reliability: 0.90 },
  aljazeerabangla: { bias: "center-left", reliability: 0.85 },
  dailystar: { bias: "center", reliability: 0.88 },
  bdnews24: { bias: "center", reliability: 0.87 },
  dhakatribune: { bias: "center", reliability: 0.86 },
  newage: { bias: "center-left", reliability: 0.84 },
  tbs: { bias: "center", reliability: 0.88 },
  prothomalo: { bias: "center", reliability: 0.89 },
  jugantor: { bias: "center", reliability: 0.82 },
  kalerkantho: { bias: "center", reliability: 0.80 },
  ittefaq: { bias: "center", reliability: 0.83 },
  samakal: { bias: "center", reliability: 0.81 },
  bangladeshpratidin: { bias: "center", reliability: 0.79 },
  dhakapost: { bias: "center", reliability: 0.82 },
  anandabazar: { bias: "center-left", reliability: 0.85 },
  cricbuzz: { bias: "center", reliability: 0.90 },
  techcrunch: { bias: "center", reliability: 0.88 }
};

const CLICKBAIT = [
  /you won'?t believe/i, /shocking/i, /must see/i, /this one trick/i,
  /doctors hate/i, /what happened next/i, /the truth about/i,
  /they don'?t want you to know/i
];

const EMOTIONAL = [
  "outrage", "fury", "shocking", "bizarre", "horrifying",
  "terrifying", "devastating", "chaos", "scandal", "explosive",
  "bombshell", "epic", "insane", "crazy", "unbelievable"
];

function scoreText(text) {
  if (!text) return { clickbait: 0, emotional: 0, sensational: 0 };
  const lower = text.toLowerCase();

  let clickbait = 0;
  for (const p of CLICKBAIT) if (p.test(lower)) clickbait++;

  let emotional = 0;
  for (const w of EMOTIONAL) if (lower.includes(w)) emotional++;

  const exclam = (text.match(/!/g) || []).length;
  const caps = (text.match(/\b[A-Z]{4,}\b/g) || []).length;

  return {
    clickbait: Math.min(clickbait / 3, 1),
    emotional: Math.min(emotional / 5, 1),
    sensational: Math.min((exclam + caps) / 6, 1)
  };
}

function analyze(item) {
  const sid = item.source && item.source.id;
  const rating = SOURCE_RATINGS[sid] || { bias: "unknown", reliability: 0.5 };
  const ts = scoreText(`${item.title} ${item.description || ""}`);

  const sensationalism = ts.clickbait * 0.4 + ts.emotional * 0.35 + ts.sensational * 0.25;
  const trust = Math.max(0, Math.min(1, rating.reliability * (1 - sensationalism * 0.4)));

  return {
    source: sid,
    bias: rating.bias,
    reliability: rating.reliability,
    sensationalism: Math.round(sensationalism * 100) / 100,
    trustScore: Math.round(trust * 100) / 100,
    flags: {
      clickbait: ts.clickbait > 0.3,
      emotional: ts.emotional > 0.4,
      sensational: ts.sensational > 0.3
    }
  };
}

function analyzeBatch(items) {
  return items.map((i) => ({ ...i, analysis: analyze(i) }));
}

module.exports = { analyze, analyzeBatch, SOURCE_RATINGS };
