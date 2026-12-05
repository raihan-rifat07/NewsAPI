"use strict";

const sharp = require("sharp");
const cache = require("../lib/cache");
const { fetchValidatedUrl } = require("./fetchValidatedUrl");

const ALLOWED_FORMATS = ["webp", "jpeg", "png", "avif"];
const DEFAULT_SIZE = 800;

// N-1: was a bare axios.get(url) — any URL incl. 169.254.169.254 /
// localhost, redirects followed blindly. Now fetchValidatedUrl: http(s)
// only, hostname resolved + private/loopback/link-local/reserved blocked,
// every redirect hop re-validated, 12 s timeout, 10 MB cap.
async function fetchRemote(url) {
  const { data } = await fetchValidatedUrl(url, {
    timeout: 12000,
    maxBytes: 10 * 1024 * 1024,
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
      Referer: new URL(url).origin + "/"
    }
  });
  return data;
}

async function process(url, opts = {}) {
  const size = Math.min(Math.max(parseInt(opts.w, 10) || DEFAULT_SIZE, 64), 2000);
  const format = ALLOWED_FORMATS.includes(opts.f) ? opts.f : "webp";
  const quality = Math.min(Math.max(parseInt(opts.q, 10) || 78, 30), 95);

  const cacheKey = `img:${url}:${size}:${format}:${quality}`;
  const cached = await cache.get(cacheKey);
  if (cached) return Buffer.from(cached.data, "base64");

  const original = await fetchRemote(url);

  let pipeline = sharp(original, { failOn: "none" }).rotate().resize({
    width: size,
    height: size,
    fit: "inside",
    withoutEnlargement: true
  });

  if (format === "webp") pipeline = pipeline.webp({ quality });
  else if (format === "jpeg") pipeline = pipeline.jpeg({ quality, mozjpeg: true });
  else if (format === "png") pipeline = pipeline.png({ compressionLevel: 9 });
  else if (format === "avif") pipeline = pipeline.avif({ quality });

  const output = await pipeline.toBuffer();

  await cache.set(cacheKey, { data: output.toString("base64") }, 24 * 3600 * 1000);

  return output;
}

module.exports = { process, ALLOWED_FORMATS };
