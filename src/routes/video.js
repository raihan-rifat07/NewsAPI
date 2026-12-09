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
//    mode=play serves the same stream with Content-Disposition: inline
//    (and Accept-Ranges) so the in-site <video> player can play it
//    directly; default mode is attachment (file download, no redirect).
const { Router } = require("express");
const { spawn } = require("child_process");
const { err } = require("../lib/errors");
const videos = require("../scraper/videos");
const { fetchValidatedStream } = require("../services/fetchValidatedUrl");

const router = Router();

// Direct media downloads: streaming cap so one huge file cannot tie up
// the server indefinitely (previously unbounded). 500 MB is generous for
// a news clip; larger files are rejected with 413.
const VIDEO_DOWNLOAD_MAX_BYTES = 500 * 1024 * 1024;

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
  } catch (e) { next(e); }
});

router.get("/video/download", async (req, res, next) => {
  try {
    const { url, format = "mp4", mode = "download" } = req.query;
    if (!url || !/^https?:\/\//i.test(url)) return next(err.validation("Missing or invalid url parameter"));
    // mode=play: inline stream for the in-site <video> player.
    // Anything else: attachment (real file download, no redirect).
    const inline = mode === "play";
    const disposition = (name) => inline
      ? `inline; filename="${name.replace(/"/g, "")}"`
      : `attachment; filename="${name.replace(/"/g, "")}"`;

    // N-2: YT/Vimeo detection must be the anchored ID regexes only. The
    // old fallback (/youtube\.com|youtu\.be/i) also matched
    // "youtube.com.evil.com", which would have handed an attacker URL to
    // yt-dlp (generic extractor fetches it server-side).
    const isYT = videos.YT_RE.test(url);
    const isVimeo = videos.VIMEO_RE.test(url);
    const isDirect = /\.(mp4|webm|mov)(\?|#|$)/i.test(url);

    if (isDirect && !isYT && !isVimeo) {
      // Direct file: stream it through, preserving Range for seeking.
      // N-2: was client.get(url, stream) with no validation — open
      // bandwidth proxy to any URL incl. private IPs. fetchValidatedStream
      // blocks private/loopback/link-local/reserved IPs (DNS-rebind safe),
      // re-validates every redirect hop, and caps the stream at 500 MB.
      const headers = { "User-Agent": "Mozilla/5.0" };
      if (req.headers.range) headers.Range = req.headers.range;
      const upstream = await fetchValidatedStream(url, { timeout: 30000, maxBytes: VIDEO_DOWNLOAD_MAX_BYTES, headers });
      const name = decodeURIComponent(url.split("/").pop().split("?")[0] || "video.mp4");
      res.status(upstream.status);
      if (upstream.headers["content-type"]) res.setHeader("Content-Type", upstream.headers["content-type"]);
      if (upstream.headers["content-length"]) res.setHeader("Content-Length", upstream.headers["content-length"]);
      if (upstream.headers["content-range"]) res.setHeader("Content-Range", upstream.headers["content-range"]);
      res.setHeader("Accept-Ranges", upstream.headers["accept-ranges"] || "bytes");
      res.setHeader("Content-Disposition", disposition(name));
      upstream.stream.pipe(res);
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
        // yt-dlp resolved this URL, but validate it anyway — same SSRF
        // guard + 500 MB stream cap as the direct branch.
        const upstream = await fetchValidatedStream(direct.url, { timeout: 30000, maxBytes: VIDEO_DOWNLOAD_MAX_BYTES, headers });
        res.status(upstream.status);
        res.setHeader("Content-Type", audioOnly ? "audio/mp4" : "video/mp4");
        if (upstream.headers["content-length"]) res.setHeader("Content-Length", upstream.headers["content-length"]);
        if (upstream.headers["content-range"]) res.setHeader("Content-Range", upstream.headers["content-range"]);
        res.setHeader("Accept-Ranges", upstream.headers["accept-ranges"] || "bytes");
        res.setHeader("Content-Disposition", disposition(`${base}.${ext}`));
        upstream.stream.pipe(res);
      } catch (e) {
        return next(err.upstream("Direct media stream failed: " + e.message));
      }
      return;
    }

    return next(err.validation("No downloadable video found at this URL — use /api/video/extract first to see what the page carries (direct .mp4/.webm, YouTube or Vimeo)."));
  } catch (e) {
    // SSRF-guard errors carry their own status (400 blocked / 413 too
    // large) — pass them through instead of masking as 502.
    if (e && typeof e.statusCode === "number" && e.statusCode < 500) return next(err.badRequest(e.message));
    next(err.upstream(e.message));
  }
});

module.exports = router;
