"use strict";

const { normalize } = require("../scraper/dedupe");

const DIMS = 256;

function hash32(str, seed = 0) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function embed(text) {
  const vec = new Float32Array(DIMS);
  const tokens = normalize(text || "").split(/\s+/).filter((w) => w.length >= 2);
  if (!tokens.length) return vec;

  for (const t of tokens) {
    const h = hash32(t);
    const idx = h % DIMS;
    const sign = (h >>> 31) ? 1 : -1;
    vec[idx] += sign;
  }

  let mag = 0;
  for (let i = 0; i < DIMS; i++) mag += vec[i] * vec[i];
  mag = Math.sqrt(mag);
  if (mag > 0) for (let i = 0; i < DIMS; i++) vec[i] /= mag;
  return vec;
}

function cosine(a, b) {
  let dot = 0;
  for (let i = 0; i < DIMS; i++) dot += a[i] * b[i];
  return dot;
}

module.exports = { embed, cosine, DIMS };
