"use strict";

// Video news endpoints.
//  GET /api/videos                 — latest videos from all channels
//  GET /api/videos/:channel        — one channel (bbcnews, aljazeera)
//  GET /api/video/extract?url=...  — videos embedded in an article page
//  GET /api/video/download?url=... — download the video file.
//    Direct .mp4/.webm links are proxied (Range supported). YouTube /
//    Vimeo links go through yt-dlp when it is installed (Dockerfile
//    installs it); without yt-dlp the endpoint returns 501 instead of
//    pretending to work. m3u8/HLS sources are reported, not remuxed here.
const { Router } = require("express");
const { spawn } = require("child_process");
const axiosRaw = require("axios");
const { err } = require("../lib/errors");
const videos = require("../scraper/videos");

const router = Router();
const client = axiosRaw.create({ timeout: 30000, maxRedirects: 5 });

function clamp(v, min, max, fb) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? fb : Math.min(max, Math.max(min, n));
}

router.get("/videos", async (req, res, next) => {
  try {
    const limit = clamp(req.query.limit, 1, 100, 30);
    const items = await videos.fetchAllVideos(limit);
    res.json({ status: true, total: items.length, channels: Object.keys(videos.VIDEO_CHANNELS), videos: items });
  } catch (e) { next(e); }
});

router.get("/videos/:channel", async (req, res, next) => {
  try {
    const limit = clamp(req.query.limit, 1, 50, 20);
    const items = await videos.fetchChannel(req.params.channel);
    res.json({ status: true, channel: req.params.channel, total: items.length, videos: items.slice(0, limit) });
  } catch (e) { next(err.badRequest(e.message)); }
});

router.get("/video/extract", async (req, res, next) => {
  try {
    const { url } = req.query;
    if (!url) return next(err.validation("Missing url parameter"));
    const out = await videos.extractFromUrl(url);
    res.json({ status: true, ...out, count: out.videos.length });
  } catch (e) { next(err.upstream(e.message)); }
});

router.get("/video/download", async (req, res, next) => {
  try {
    const { url, format = "mp4" } = req.query;
    if (!url || !/^https?:\/\//i.test(url)) return next(err.validation("Missing or invalid url parameter"));

    const isYT = videos.YT_RE.test(url) || /youtube\.com|youtu\.be/i.test(url);
    const isVimeo = videos.VIMEO_RE.test(url) || /vimeo\.com/i.test(url);
    const isDirect = /\.(mp4|webm|mov)(\?|#|$)/i.test(url);

    if (isDirect && !isYT && !isVimeo) {
      // Direct file: stream it through, preserving Range for seeking.
      const headers = { "User-Agent": "Mozilla/5.0" };
      if (req.headers.range) headers.Range = req.headers.range;
      const upstream = await client.get(url, { responseType: "stream", headers });
      const name = decodeURIComponent(url.split("/").pop().split("?")[0] || "video.mp4");
      res.status(upstream.status);
      if (upstream.headers["content-type"]) res.setHeader("Content-Type", upstream.headers["content-type"]);
      if (upstream.headers["content-length"]) res.setHeader("Content-Length", upstream.headers["content-length"]);
      if (upstream.headers["content-range"]) res.setHeader("Content-Range", upstream.headers["content-range"]);
      res.setHeader("Content-Disposition", `attachment; filename="${name.replace(/"/g, "")}"`);
      upstream.data.pipe(res);
      return;
    }

    if (isYT || isVimeo) {
      // Resolve the direct media URL with yt-dlp FIRST. If yt-dlp cannot
      // reach the video (VM egress blocks YouTube watch pages; Render
      // does not), fail here with a 502 — never stream an empty 200.
      const { execFile } = require("child_process");
      const hasYtdlp = await new Promise((ok) => execFile("yt-dlp", ["--version"], (e) => ok(!e)));
      if (!hasYtdlp) {
        return res.status(501).json({
          status: false,
          error: { code: "YTDLP_MISSING", message: "yt-dlp is not installed on this server, so YouTube/Vimeo downloads are unavailable. Install yt-dlp (Dockerfile already does) or open the watch URL.", watchUrl: url }
        });
      }
      const audioOnly = format === "mp3" || format === "audio";
      // Try the preferred format first, then plain "best" (some Shorts
      // have no mp4 variant at all — "format is not available" is real).
      const fmts = audioOnly ? ["bestaudio/best"] : ["best[ext=mp4]/best", "best"];
      let direct = null;
      for (const fmt of fmts) {
        direct = await new Promise((resolve) => {
          execFile("yt-dlp", ["--no-warnings", "-g", "-f", fmt, url], { timeout: 120000 }, (e, stdout, stderr) => {
            if (e) return resolve({ error: (stderr || e.message || "").trim().split("\n").slice(-2).join(" ").slice(0, 300) });
            const line = String(stdout || "").trim().split("\n")[0];
            resolve(line ? { url: line } : { error: "yt-dlp returned no media URL" });
          });
        });
        if (!direct.error) break;
        if (!/format is not available/i.test(direct.error)) break;
      }
      if (direct.error) {
        return res.status(502).json({
          status: false,
          error: { code: "YTDLP_FAILED", message: "yt-dlp could not resolve this video: " + direct.error, watchUrl: url }
        });
      }
      const idMatch = url.match(videos.YT_RE) || url.match(videos.VIMEO_RE);
      const base = (idMatch && idMatch[1]) || "video";
      const ext = audioOnly ? "m4a" : "mp4";
      try {
        const headers = { "User-Agent": "Mozilla/5.0" };
        if (req.headers.range) headers.Range = req.headers.range;
        const upstream = await client.get(direct.url, { responseType: "stream", headers });
        res.status(upstream.status);
        res.setHeader("Content-Type", audioOnly ? "audio/mp4" : "video/mp4");
        if (upstream.headers["content-length"]) res.setHeader("Content-Length", upstream.headers["content-length"]);
        if (upstream.headers["content-range"]) res.setHeader("Content-Range", upstream.headers["content-range"]);
        res.setHeader("Content-Disposition", `attachment; filename="${base}.${ext}"`);
        upstream.data.pipe(res);
      } catch (e) {
        return next(err.upstream("Direct media stream failed: " + e.message));
      }
      return;
    }

    return next(err.validation("No downloadable video found at this URL — use /api/video/extract first to see what the page carries (direct .mp4/.webm, YouTube or Vimeo)."));
  } catch (e) { next(err.upstream(e.message)); }
});

module.exports = router;
