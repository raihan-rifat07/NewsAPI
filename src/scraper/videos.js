"use strict";

// Video news: YouTube channel RSS feeds (public, no API key) + video
// extraction from article pages (og:video / <video> / YouTube & Vimeo embeds).
// Only channel IDs verified live (200 + real Atom feed) are listed here.
// Do NOT guess channel IDs — an unverified ID returns 404 and an empty feed.
const cheerio = require("cheerio");
const axiosRaw = require("axios");
const cache = require("../lib/cache");
const logger = require("../lib/logger");
const { fetchValidatedUrl } = require("../services/fetchValidatedUrl");

const client = axiosRaw.create({ timeout: 15000, maxRedirects: 5 });

const VIDEO_CHANNELS = {
  bbcnews: {
    id: "bbcnews", name: "BBC News", channelId: "UC16niRr50-MSBwiO3YDb3RA",
    lang: "en", base: "https://www.youtube.com/@BBCNews"
  },
  aljazeera: {
    id: "aljazeera", name: "Al Jazeera English", channelId: "UCNye-wNBqNL5ZzHSJj3l8Bg",
    lang: "en", base: "https://www.youtube.com/@aljazeeraenglish"
  }
};

const YT_RE = /(?:youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i;
const VIMEO_RE = /vimeo\.com\/(?:video\/)?(\d+)/i;

function ytFeedUrl(channelId) {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
}

function parseYTFeed(xml, channel) {
  const $ = cheerio.load(xml, { xmlMode: true, decodeEntities: true });
  const items = [];
  $("entry").each((_, el) => {
    const $el = $(el);
    const videoId = ($el.find("yt\\:videoId").first().text() || "").trim();
    const title = $el.find("title").first().text().trim();
    const link = $el.find("link").first().attr("href") || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : "");
    const published = $el.find("published").first().text().trim();
    const desc = $el.find("media\\:description").first().text().trim() || "";
    const thumb = $el.find("media\\:thumbnail").first().attr("url") || null;
    if (videoId && title) {
      items.push({
        videoId, title, link,
        description: desc.slice(0, 320) || null,
        thumbnail: thumb,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        published: published ? new Date(published).toISOString() : null,
        duration: null,
        channel: { id: channel.id, name: channel.name, channelId: channel.channelId, lang: channel.lang }
      });
    }
  });
  return items;
}

async function fetchChannel(channelId, { bypass = false } = {}) {
  const channel = Object.hasOwn(VIDEO_CHANNELS, channelId) ? VIDEO_CHANNELS[channelId] : null;
  if (!channel) throw new Error(`Unknown video channel: ${channelId}`);
  const key = `videos:${channelId}`;
  if (!bypass) {
    const cached = await cache.get(key);
    if (cached) return cached;
  }
  const res = await client.get(ytFeedUrl(channel.channelId), {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36", Accept: "application/atom+xml, application/xml, */*" }
  });
  const items = parseYTFeed(res.data, channel);
  await cache.set(key, items);
  return items;
}

async function fetchAllVideos(limit = 50, { bypass = false } = {}) {
  const results = await Promise.allSettled(Object.keys(VIDEO_CHANNELS).map((id) => fetchChannel(id, { bypass })));
  let all = [];
  for (const r of results) {
    if (r.status === "fulfilled") all.push(...r.value);
    else logger.warn({ err: r.reason && r.reason.message }, "video channel fetch failed");
  }
  all.sort((a, b) => new Date(b.published || 0) - new Date(a.published || 0));
  return all.slice(0, limit);
}

// Extract playable video info from any article / video page.
// Returns direct file URLs when the page carries them (og:video, <video>,
// <source>), otherwise the YouTube/Vimeo embed + watch URL. Never invents a URL.
function extractVideosFromHtml(html, pageUrl) {
  const $ = cheerio.load(html);
  const found = [];
  const push = (v) => {
    if (!v.url || found.some((x) => x.url === v.url)) return;
    found.push(v);
  };

  const ogVideo = $('meta[property="og:video:secure_url"]').attr("content") || $('meta[property="og:video"]').attr("content");
  if (ogVideo) push({ url: ogVideo, type: "direct", provider: "opengraph" });
  const twPlayer = $('meta[name="twitter:player"]').attr("content");
  if (twPlayer) push({ url: twPlayer, type: "embed", provider: "twitter-player" });

  $("video").each((_, el) => {
    const $el = $(el);
    const src = $el.attr("src") || $el.find("source").first().attr("src");
    const poster = $el.attr("poster") || null;
    if (src) push({ url: src.startsWith("/") && pageUrl ? new URL(src, pageUrl).href : src, type: "direct", provider: "video-tag", poster });
  });
  $("source").each((_, el) => {
    const src = $(el).attr("src");
    if (src && /\.(mp4|webm|m3u8|mov)(\?|$)/i.test(src)) {
      push({ url: src.startsWith("/") && pageUrl ? new URL(src, pageUrl).href : src, type: "direct", provider: "source-tag" });
    }
  });
  $("iframe").each((_, el) => {
    const src = $(el).attr("src") || "";
    const yt = src.match(YT_RE);
    if (yt) push({ url: `https://www.youtube.com/watch?v=${yt[1]}`, embedUrl: `https://www.youtube.com/embed/${yt[1]}`, videoId: yt[1], type: "youtube", provider: "youtube" });
    const vm = src.match(VIMEO_RE);
    if (vm) push({ url: `https://vimeo.com/${vm[1]}`, embedUrl: `https://player.vimeo.com/video/${vm[1]}`, videoId: vm[1], type: "vimeo", provider: "vimeo" });
  });

  // YouTube / Vimeo links anywhere in the page body.
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") || "";
    const yt = href.match(YT_RE);
    if (yt) push({ url: `https://www.youtube.com/watch?v=${yt[1]}`, embedUrl: `https://www.youtube.com/embed/${yt[1]}`, videoId: yt[1], type: "youtube", provider: "youtube" });
  });

  return found;
}

async function extractFromUrl(url) {
  // A YouTube / Vimeo watch page is a JS app — its HTML carries no
  // og:video or <video> tag, so return the video itself directly.
  const yt = url.match(YT_RE);
  if (yt) return { url, title: null, thumbnail: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`, videos: [{ url: `https://www.youtube.com/watch?v=${yt[1]}`, embedUrl: `https://www.youtube.com/embed/${yt[1]}`, videoId: yt[1], type: "youtube", provider: "youtube" }] };
  const vm = url.match(VIMEO_RE);
  if (vm) return { url, title: null, thumbnail: null, videos: [{ url: `https://vimeo.com/${vm[1]}`, embedUrl: `https://player.vimeo.com/video/${vm[1]}`, videoId: vm[1], type: "vimeo", provider: "vimeo" }] };
  // N-2: was client.get(url) with no validation — any URL incl. private
  // IPs, redirects followed blindly. fetchValidatedUrl blocks private /
  // loopback / link-local / reserved IPs (DNS-rebind safe) and re-validates
  // every redirect hop. 5 MB cap: this is an HTML page, not media.
  const { data, finalUrl } = await fetchValidatedUrl(url, {
    timeout: 15000,
    maxBytes: 5 * 1024 * 1024,
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36", Accept: "text/html,application/xhtml+xml,*/*" }
  });
  const html = data.toString("utf8");
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr("content") || $("title").first().text().trim() || null;
  const thumbnail = $('meta[property="og:image"]').attr("content") || null;
  return { url: finalUrl, title, thumbnail, videos: extractVideosFromHtml(html, finalUrl) };
}

module.exports = {
  VIDEO_CHANNELS, fetchChannel, fetchAllVideos, parseYTFeed,
  extractVideosFromHtml, extractFromUrl, YT_RE, VIMEO_RE
};
