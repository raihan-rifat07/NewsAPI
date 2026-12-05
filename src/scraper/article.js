"use strict";

// Full-text article extraction. Fetches the article page and pulls the
// readable body (article / main / largest <p> cluster), author, publish
// date, hero image and any embedded videos. Host allowlist = the news
// sources in feeds.js + YouTube/Vimeo, so this endpoint cannot be used
// as an open proxy to arbitrary sites.
const cheerio = require("cheerio");
const cache = require("../lib/cache");
const { FEEDS } = require("./feeds");
const { extractVideosFromHtml } = require("./videos");
const { fetchValidatedUrl } = require("../services/fetchValidatedUrl");

const ALLOWED_HOSTS = new Set([
  ...Object.values(FEEDS).map((s) => { try { return new URL(s.base).hostname; } catch { return null; } }).filter(Boolean),
  "www.youtube.com", "youtube.com", "youtu.be", "vimeo.com", "player.vimeo.com"
]);

function hostAllowed(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    for (const a of ALLOWED_HOSTS) if (h === a.replace(/^www\./, "") || h.endsWith("." + a.replace(/^www\./, ""))) return true;
    return false;
  } catch { return false; }
}

function extractArticle(html, url) {
  const $ = cheerio.load(html);
  $("script, style, noscript, iframe, nav, header, footer, aside, form, .ad, [class*=ad-]").remove();
  const title = $('meta[property="og:title"]').attr("content") || $("h1").first().text().trim() || $("title").first().text().trim() || null;
  const description = $('meta[property="og:description"]').attr("content") || $('meta[name="description"]').attr("content") || null;
  const image = $('meta[property="og:image"]').attr("content") || null;
  const author = $('meta[name="author"]').attr("content") || $('meta[property="article:author"]').attr("content") || $(".author, [class*=author]").first().text().trim() || null;
  const published = $('meta[property="article:published_time"]').attr("content") || $('time[datetime]').first().attr("datetime") || null;

  // Prefer <article>, else <main>, else the container with most <p> text.
  let container = $("article").first();
  if (!container.length) container = $("main").first();
  if (!container.length) {
    let best = null, bestLen = 0;
    $("div, section").each((_, el) => {
      const len = $(el).find("p").text().length;
      if (len > bestLen) { bestLen = len; best = $(el); }
    });
    container = best || $("body");
  }
  const paragraphs = [];
  container.find("p, h2").each((_, el) => {
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (t.length > 40) paragraphs.push(t);
  });
  const text = paragraphs.join("\n\n");
  const videos = extractVideosFromHtml(html, url);
  return {
    url, title, description, image, author: author || null,
    published: published ? new Date(published).toISOString() : null,
    paragraphs, wordCount: text.split(/\s+/).filter(Boolean).length,
    readMinutes: Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200)),
    text, videos
  };
}

async function fetchArticle(url, { bypass = false } = {}) {
  if (!/^https?:\/\//i.test(url)) throw new Error("URL must start with http:// or https://");
  if (!hostAllowed(url)) throw new Error("Host not allowed — only configured news sources and YouTube/Vimeo can be fetched");
  const key = "article:" + url;
  if (!bypass) {
    const cached = await cache.get(key);
    if (cached) return cached;
  }
  const res = await fetchValidatedUrl(url, {
    timeout: 15000,
    maxBytes: 5 * 1024 * 1024,
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36", Accept: "text/html,application/xhtml+xml,*/*" }
  });
  // N-4: the host allowlist above only checked the INITIAL url, but the
  // old client followed redirects blindly — an allowlisted news host could
  // redirect onto a private/internal URL. fetchValidatedUrl already blocks
  // private IPs on every hop; re-check the allowlist against the FINAL url
  // too, so a redirect off the allowlist is rejected as well.
  if (!hostAllowed(res.finalUrl)) throw new Error("Host not allowed — only configured news sources and YouTube/Vimeo can be fetched");
  const out = extractArticle(res.data.toString("utf8"), res.finalUrl);
  await cache.set(key, out);
  return out;
}

module.exports = { fetchArticle, extractArticle, hostAllowed, ALLOWED_HOSTS };
