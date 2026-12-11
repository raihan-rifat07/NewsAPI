"use strict";

const axios = require("axios");
const cache = require("../lib/cache");

const SUPPORTED = ["en", "bn", "hi", "ur", "ar", "fr", "es", "de", "zh", "ja", "ru", "auto"];

async function translate(text, target = "en", source = "auto") {
  if (!text || typeof text !== "string") return text;
  if (!SUPPORTED.includes(target)) throw new Error(`Unsupported target: ${target}`);

  const key = `tr:${source}:${target}:${text.slice(0, 120)}`;
  const cached = await cache.get(key);
  if (cached) return cached;

  try {
    const { data } = await axios.get("https://translate.googleapis.com/translate_a/single", {
      params: { client: "gtx", sl: source, tl: target, dt: "t", q: text.slice(0, 2000) },
      timeout: 12000,
      signal: AbortSignal.timeout(12000)
    });
    const out = (data[0] || []).map((x) => x[0]).join("");
    if (out) await cache.set(key, out, 24 * 3600 * 1000);
    return out;
  } catch {
    return text;
  }
}

module.exports = { translate, SUPPORTED };
