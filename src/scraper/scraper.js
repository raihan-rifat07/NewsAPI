"use strict";

const cheerio = require("cheerio");
const axios = require("axios-retry");
const axiosRaw = require("axios");
const { FEEDS, CATEGORIES } = require("./feeds");
const cache = require("../lib/cache");
const { dedupe } = require("./dedupe");
const logger = require("../lib/logger");
const metrics = require("../services/metrics");

const axiosRetry = axios.default || axios;

const client = axiosRaw.create({ timeout: 15000 });
const retryClient = axiosRetry;
try {
  retryClient(client, {
    retries: 3,
    retryDelay: retryClient.exponentialDelay,
    retryCondition: (e) =>
      retryClient.isNetworkOrIdempotentRequestError(e) ||
      (e.response && e.response.status >= 500)
  });
} catch {}

const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

async function fetchXML(url, { bypass = false } = {}) {
  const key = "xml:" + url;
  if (!bypass) {
    const cached = await cache.get(key);
    if (cached) return cached;
  }

  const start = process.hrtime.bigint();
  const res = await client.get(url, {
    headers: {
      "User-Agent": pick(UAS),
      "Accept": "application/rss+xml, application/xml, text/xml, */*",
      "Accept-Language": "en-US,en;q=0.9,bn;q=0.8"
    },
    maxRedirects: 5
  });
  const sec = Number(process.hrtime.bigint() - start) / 1e9;
  metrics.sourceLatency.observe({ source: url, status: "ok" }, sec);

  await cache.set(key, res.data);
  return res.data;
}

function extractImage($el) {
  let img = $el.find("media\\:content").first().attr("url");
  if (img) return img;
  img = $el.find("media\\:thumbnail").first().attr("url");
  if (img) return img;
  const enc = $el.find("enclosure").first();
  if ((enc.attr("type") || "").startsWith("image")) return enc.attr("url") || null;
  const descHtml = $el.find("description").first().text() || "";
  const m = descHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (m) return m[1];
  const it = $el.find("image").first().text().trim();
  if (it && it.startsWith("http")) return it;
  return null;
}

function parseRSS(xml, sourceId) {
  const source = FEEDS[sourceId];
  const $ = cheerio.load(xml, { xmlMode: true, decodeEntities: true });
  const items = [];

  $("item, entry").each((_, el) => {
    const $el = $(el);
    const title = $el.find("title").first().text().trim().replace(/^<!\[CDATA\[|\]\]>$/g, "");
    const link =
      $el.find("link").first().text().trim() ||
      $el.find("link").first().attr("href") ||
      $el.find("guid").first().text().trim() || "";
    const pubDate =
      $el.find("pubDate").first().text().trim() ||
      $el.find("published").first().text().trim() ||
      $el.find("updated").first().text().trim() || null;
    const descRaw =
      $el.find("description").first().text() ||
      $el.find("summary").first().text() ||
      $el.find("content").first().text() || "";
    const description = descRaw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 320) || null;
    const image = extractImage($el);
    const rssCat = $el.find("category").first().text().trim().toLowerCase() || null;

    if (title && link) {
      let parsedDate = null;
      if (pubDate) {
        try { parsedDate = new Date(pubDate).toISOString(); } catch {}
      }
      items.push({
        title,
        link: link.startsWith("/") ? source.base + link : link,
        description,
        image,
        pubDate: parsedDate,
        category: rssCat,
        source: {
          id: sourceId,
          name: source.name,
          nameLocal: source.nameLocal || null,
          lang: source.lang,
          flag: source.flag,
          color: source.color
        }
      });
    }
  });

  return items;
}

async function fetchSource(sourceId, category = "top", { bypass = false } = {}) {
  const source = Object.hasOwn(FEEDS, sourceId) ? FEEDS[sourceId] : null;
  if (!source) throw new Error(`Unknown source: ${sourceId}`);
  const feedUrl = source.rss[category] || source.rss.top;
  const key = `src:${sourceId}:${category}`;
  if (!bypass) {
    const cached = await cache.get(key);
    if (cached) return cached;
  }
  const xml = await fetchXML(feedUrl, { bypass });
  const items = parseRSS(xml, sourceId);
  await cache.set(key, items);
  return items;
}

async function fetchAll(category = "top", limit = 200, { bypass = false, dedupeMode = true } = {}) {
  const key = `all:${category}:${limit}:${dedupeMode}`;
  if (!bypass) {
    const cached = await cache.get(key);
    if (cached) return cached;
  }

  const results = await Promise.allSettled(
    Object.keys(FEEDS).map((id) => fetchSource(id, category, { bypass }))
  );

  let all = [];
  for (const r of results) {
    if (r.status === "fulfilled") all.push(...r.value);
    else logger.warn({ err: r.reason && r.reason.message }, "source fetch failed");
  }

  all.sort((a, b) => {
    if (!a.pubDate && !b.pubDate) return 0;
    if (!a.pubDate) return 1;
    if (!b.pubDate) return -1;
    return new Date(b.pubDate) - new Date(a.pubDate);
  });

  if (dedupeMode) all = dedupe(all);

  const sliced = all.slice(0, limit);
  await cache.set(key, sliced);
  return sliced;
}

async function search(query, limit = 30) {
  const all = await fetchAll("top", 500);
  const q = query.toLowerCase();
  return all.filter((i) =>
    i.title.toLowerCase().includes(q) ||
    (i.description && i.description.toLowerCase().includes(q))
  ).slice(0, limit);
}

const { detectCategory } = require("./categorize");

module.exports = {
  fetchAll,
  fetchSource,
  search,
  parseRSS,
  FEEDS,
  CATEGORIES,
  detectCategory
};
