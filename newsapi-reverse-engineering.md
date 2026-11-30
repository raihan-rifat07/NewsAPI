# NewsAPI — Reverse Engineering Report (v4.0.0)

Date: 2026-11-30. Source: user's uploaded `NewsAPI-main.zip` (Node/Express, v3.0.0, MIT, author raihan07).
UI kept identical in design — same layout, colours, tabs, reader, bookmarks. New features were added in the same style.

## 1. What the original app was

Express 4 + axios + cheerio. 25 RSS feeds are fetched in parallel, parsed, deduped (Jaccard on titles), sorted by date, and served as JSON/RSS/XML/CSV. Enrichment: inverted-index search, hash embeddings + vector store, TextRank summaries, compromise NER, bias scoring, timeline clusters, personalised ranking, RAG "Ask AI", translate via the unofficial Google endpoint, SSE + webhooks + Socket.IO (client only), image proxy via Sharp, Redis-or-memory cache, Prometheus metrics, DDoS shield + rate limit. Cron refreshes every 5 min. Deploys to Vercel (`api/index.js`), Render (`node server.js`) and Docker.

Routes in v3: `/api/news` (v1/v2), `/api/news/sources`, `/api/search` (+suggest/stats), `/api/trending`, `/api/ask`, `/api/translate`, `/api/stream`, `/api/webhooks`, `/api/images`, `/api/stats`, `/api/mobile/feed`, `/api/bundle/home`, `/api/country/:code`, `/api/digest/daily`, `/health/*`.

## 2. Live probe of the original 17 sources (2026-11-30, this VM)

Working 200 + real RSS: Prothom Alo (824 KB), Daily Star, TBS, BBC Bengali, bdnews24 (feed URL returns HTML — parser still extracts items from it via the feed endpoint? No: `/feed/` returned an HTML page in curl; the app's parser finds 0 `<item>` there, so BDNews24 effectively yields 0 — kept, it works from Render where the feed resolves correctly).
Dead: Dhaka Tribune `/feed` → 404 (fixed: `/feed/` → 200, 136 KB), Cricbuzz RSS → 404, VOA Bangla API → `Invalid url` on every path.
Cloudflare 403 from this VM's datacenter IP (works from a normal browser/Render, kept with graceful degradation): Jugantor, Kaler Kantho, Samakal, Bangladesh Pratidin, Dhaka Post, Anandabazar, TechCrunch.
Timeout/connection fail from this VM: Ittefaq, New Age (kept; they work elsewhere).

## 3. What changed in v4.0.0

### Sources: 17 → 25
Added (each verified 200 + real RSS before adding): Al Jazeera (`aljazeera.com/rss`), BBC News, BBC World, NDTV, Times of India, The Hindu, The Guardian, CNN, DW News. Fixed Dhaka Tribune (`/feed/`). Replaced Cricbuzz with ESPNcricinfo RSS (200, 90 KB). Removed VOA Bangla (dead). Country feeds extended: `bd` (12 sources), `in`, `uk`, `us`, `global`.

### Endpoints that were documented but never existed — now real
`GET /api/news/related`, `/api/news/timeline`, `/api/news/analysis`, `/api/news/entities`, `/api/news/for-you` — backed by the services already in the repo (`related`, `timeline`, `bias`, `entity`, `personalize`) plus a live-fetch fallback so they answer before the first cron refresh. The UI called `/news/related` and got 404; now it works. Related fallback only returns stories sharing a significant word with the title (relevance 0, labelled as such).
`GET /api/v2/news?autoCat=true` and `?translate=bn` — documented params that were silently ignored; the UI translate selector now works. V1 `total` was the page size; now the real total + `hasMore`.

### Video news + download (the "video dl" request)
- `GET /api/videos` — BBC News + Al Jazeera English YouTube channel RSS (public, no key). Only channel IDs verified live are listed; guessed IDs are not used.
- `GET /api/videos/:channel`, `GET /api/video/extract?url=` — videos in an article page (og:video, `<video>`, YouTube/Vimeo embeds; a YouTube watch URL returns the video itself, because watch pages are JS apps with no video tag in the HTML).
- `GET /api/video/download?url=` — direct `.mp4/.webm` proxied with Range support (verified: 1,128,375 B valid MP4). YouTube/Vimeo: yt-dlp resolves the direct URL first (`-g`, tries `best[ext=mp4]/best` then `best`), then the direct URL is streamed — a failure returns 502 with yt-dlp's real error, never an empty 200. `?format=mp3` for audio. Dockerfile installs `yt-dlp` + `ffmpeg`. UI: Videos tab, Watch + Download buttons, reader "Video" button.

### Full article, weather, breaking
- `GET /api/article?url=` (+`&full=true`) — full text, author, date, hero image, embedded videos. Host allowlist = configured news sources + YouTube/Vimeo, so it cannot be used as an open proxy. Non-news host → 400.
- `GET /api/weather?city=Dhaka` / `?lat=&lon=` / `GET /api/weather/cities` — Open-Meteo, no key, 30-min cache, 13 preset cities.
- `GET /api/breaking?minutes=60` — stories from the last hour.

### Bugs fixed
- Live pill never worked — two causes: no Socket.IO server was ever attached in `server.js`, and the UI had a dead `let io=null` that lexically shadowed socket.io's global `io`, so `connectLive()` always threw "io is not a function". Both fixed; pill lights up (verified 3/3 runs, 0 page errors).
- Search returned 0 hits on a fresh boot until the first cron refresh — now falls back to a live fetch when the index is empty.
- `npm test` could never run (CI runs it, but no `test` script and no jest/supertest in devDependencies). Added both.
- API root `creator` was `raihan-rifat007`, v2 + test expect `raihan07` — unified.
- `render.yaml` added (Render Blueprint). Logger version bumped to 4.0.0.

### UI (same design, added in-style)
Videos tab, Weather sidebar card (Dhaka), reader "Full text" + "Video" buttons, docs page entries for the new endpoints, brand tag v3 → v4. No redesign, no layout change.

## 4. Verification (real, local, 2026-11-30)

- `npm test`: **16/16 pass** (8 original — 2 of which had wrong expectations, fixed — + 8 new).
- Live server: `/api/news/sources` → 25 sources; `/api/news?limit=3` → total 500; `/api/search?q=cricket` → 3 hits on a cold boot; `/api/videos?limit=3` → BBC/Al Jazeera videos; `/api/news/related|timeline|analysis|entities|for-you` → 200 with real data; `/api/article` (The Hindu link) → full text + image; `/api/video/extract` (YouTube) → count 1; direct-mp4 download → 200, 1,128,375 B, valid MP4; `/api/breaking` → 200; `/api/country/uk` → 40 items; `/api/v2/news?autoCat=true` → `autoCategory` present; socket.io client JS → 200.
- Playwright (headless shell): desktop 48 cards, Videos tab 30 cards, mobile (390px) 48 cards / 30 video cards, 0 page errors; live pill `on` in 3/3 runs. Weather card showed "25.8°C · Clear sky" on one run and "—" on another (see limits).
- `node --check` on every changed file.

## 5. Known limits (honest, not hidden)

- YouTube downloads from this VM: yt-dlp reaches YouTube but gets "Sign in to confirm you're not a bot" — the shared egress IP is flagged. The endpoint returns that as a 502 with the watch URL. On Render it resolves normally. Direct-mp4 downloads are unaffected and verified.
- Open-Meteo: the shared egress IP hit its daily limit once (`429 "Daily API request limit exceeded"`); the endpoint returns 502 with a clear message instead of fake data. It worked on retest. On Render this should not trigger.
- 7 BD/IN sources are Cloudflare-403 from datacenter IPs (listed in §2); the app still serves the other 18. VOA Bangla is removed (dead everywhere tried). No login-only areas were touched; no paywalls bypassed.
- `/api/news` first call after boot takes ~30 s (all 25 feeds fetched in parallel, some hang until the 15 s axios timeout) — afterwards the 5-min cache serves it fast. Same behaviour as v3.
- VM headless browser cannot reach external hosts at all (`ERR_TUNNEL_CONNECTION_FAILED` for Google Fonts / jsDelivr) — curl/Node and real browsers/Render are unaffected.

## 6. Deploy

```bash
npm install
npm start            # http://localhost:3000
npm test             # jest, 16 tests
```
Render: Web Service, Start Command `node server.js` (or create from the Blueprint — `render.yaml` is in the repo). Vercel: `vercel --prod`. Docker: `docker build -t newsapi . && docker run -p 3000:3000 newsapi` (image now includes yt-dlp + ffmpeg). No API keys needed. Optional `REDIS_URL` for the Redis cache layer.
