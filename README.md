<!-- ==================== HEADER ==================== -->

<p align="center">
  <img src="public/logo.png" alt="NewsAPI Logo" width="110">
</p>

<h1 align="center">NewsAPI</h1>

<p align="center">
  <strong>Every headline, one feed.</strong>
</p>

<p align="center">
  A multi-source news aggregation API serving real-time Bangla and English news from 26 publishers — deduplicated, categorized, searchable, and summarized, with no external API key and no paid service.
</p>

<p align="center">
  <a href="https://github.com/raihan-rifat07/NewsAPI">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/github/stars/raihan-rifat07/NewsAPI?style=for-the-badge&logo=github&label=Stars" alt="Stars">
  <img src="https://img.shields.io/github/forks/raihan-rifat07/NewsAPI?style=for-the-badge&logo=github&label=Forks" alt="Forks">
  <img src="https://img.shields.io/github/issues/raihan-rifat07/NewsAPI?style=for-the-badge&label=Issues" alt="Issues">
  <img src="https://img.shields.io/github/last-commit/raihan-rifat07/NewsAPI?style=for-the-badge&label=Last Commit" alt="Last Commit">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-4.0.1-0a0a0a?style=flat-square" alt="Version">
  <img src="https://img.shields.io/badge/node-%3E%3D20-3c873a?style=flat-square&logo=node.js&logoColor=white" alt="Node">
  <img src="https://img.shields.io/badge/express-4.x-0a0a0a?style=flat-square&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/socket.io-4.x-0a0a0a?style=flat-square&logo=socket.io&logoColor=white" alt="Socket.IO">
  <img src="https://img.shields.io/badge/docker-ready-2496ed?style=flat-square&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/tests-26_passing-22c55e?style=flat-square" alt="Tests">
  <img src="https://img.shields.io/badge/license-MIT-0a0a0a?style=flat-square" alt="License">
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#api-reference">API Reference</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#deployment">Deployment</a>
</p>

---

## Screenshots

No live deployment is verified yet (see [Limits and honest notes](#limits-and-honest-notes)), so there is no live screenshot here. The images below are the project's own brand assets from this repo.

![NewsAPI social preview](public/preview.png)

![NewsAPI banner](docs/banner.png)

The reader UI (`public/index.html`) and the API documentation page (`public/docs.html`) ship with the project — run it locally and open `http://localhost:3000` to see them.

## Overview

**NewsAPI** normalizes 26 heterogeneous RSS feeds into one consistent JSON schema. It handles deduplication, categorization, translation, summarization, entity extraction, bias scoring, and full-text search out of the box — with zero external API keys and zero paid services. Redis is optional; every feature works in memory.

| Principle | Meaning |
|:---|:---|
| Zero friction | Clone, install, run. Nothing else. |
| Graceful degradation | Redis is optional. Every feature works in-memory. |
| Production-first | Tracing, structured logs, metrics, health probes included. |

### Project Highlights

| Component | Technology |
|---|---|
| Backend | Node.js + Express |
| Realtime | Socket.IO + Server-Sent Events |
| Cache | Redis (optional) + in-memory LRU |
| Search | Inverted index + 256-dim hash embeddings |
| NLP | compromise + TextRank |
| Images | Sharp (WebP/AVIF) |
| Testing | Jest + Supertest |
| Deployment | Vercel, Render, Docker |

## Features

### Data layer

| Feature | Detail |
|:---|:---|
| 26 publishers | Prothom Alo, The Daily Star, BBC Bengali, Al Jazeera, BBC News, The Guardian, CNN, NDTV, Times of India, The Hindu, DW News, ESPNcricinfo, TechCrunch — see [Sources](#sources) |
| Bilingual | Bangla and English, first class |
| Smart deduplication | Jaccard similarity clustering merges the same story across publishers |
| Auto categorization | Keyword-weighted classification into 7 categories |
| Multi-format output | JSON, RSS, XML, CSV via `?format=` |
| Full article text | `GET /api/article` extracts title, paragraphs, author, date, hero image, embedded videos |
| Video news | `GET /api/videos` from BBC News and Al Jazeera English YouTube channels; extract and download helpers |
| Weather | `GET /api/weather` via Open-Meteo, no key, 30-minute cache, 13 preset cities |
| Breaking news | `GET /api/breaking` for stories published in the last hour |

### Intelligence layer

| Feature | Detail |
|:---|:---|
| Full-text search | Inverted index with fuzzy prefix matching, plus autocomplete |
| Ask AI (RAG) | Retrieval-augmented answers with citations |
| TextRank summaries | Extractive two-sentence summaries via `?summary=true` |
| Entity extraction | People, places, organizations, topics |
| Bias analysis | Source reliability and sensationalism scoring |
| Timeline | Story timeline across sources for a single developing story |
| Related articles | Vector similarity (256-dim hash embeddings, cosine) |
| Personalized feed | `GET /api/news/for-you` ranks by reading profile |
| Translation | `GET /api/translate` across 10 languages; `?translate=bn` on v2 news |

### Realtime layer

| Feature | Detail |
|:---|:---|
| Server-Sent Events | `GET /api/stream` live feed, with a client-count status endpoint |
| Webhooks | HMAC-signed delivery, exponential backoff, dead-letter queue |
| Socket.IO | Bidirectional channel; the web UI live pill listens for `news` events |
| Background refresh | Cron-driven feed refresh every 5 minutes |
| In-memory queue | Retry with backoff, no external broker |

### Operations layer

| Feature | Detail |
|:---|:---|
| Structured logging | Pino with redaction and per-request IDs |
| Prometheus metrics | `GET /health/metrics` |
| Health probes | `/health/live`, `/health/ready`, `/health/startup`, `/health/queues` |
| DDoS shield | Per-IP rate limiting with auto-ban |
| Rate limiting | 120 requests per minute per IP on `/api` (see `RATE_LIMIT`) |
| Graceful shutdown | SIGTERM and SIGINT handlers |
| API versioning | v1 stable, v2 richer metadata with cursor pagination |

---

## Installation

### Requirements

- Node.js 20+
- npm
- Git
- Docker (optional, for containerized runs)
- Redis (optional — every feature works in-memory without it)

### 1. Clone the Repository

```bash
git clone https://github.com/raihan-rifat07/NewsAPI.git
cd NewsAPI
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

See [Configuration](#configuration) for every variable.

### 4. Start the Server

```bash
npm start
```

Server runs at `http://localhost:3000`.

```bash
npm run dev    # nodemon with hot reload
npm test       # jest + supertest, 26 tests
```

### Docker

```bash
docker build -t newsapi .
docker run -p 3000:3000 --env-file .env newsapi
```

The image is `node:20-alpine` with `ffmpeg` and `yt-dlp` installed, which is what enables real YouTube/Vimeo downloads on `GET /api/video/download`. A `docker-compose.yml` at the repo root runs the API + Redis: `docker compose up`.

---

## API Reference

Base URL is your own deployment, for example `http://localhost:3000/api`. No auth is required. Default version is v1. Rate limit is 120 requests per minute per IP. Cache TTL is 5 minutes.

### News

| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/api/news` | Fetch articles, defaults to v1 |
| GET | `/api/v1/news` | Version 1, stable |
| GET | `/api/v2/news` | Version 2, richer metadata, cursor pagination |
| GET | `/api/versions` | List available API versions |
| GET | `/api/news/sources` | All sources with metadata |
| GET | `/api/news/related` | Related articles by vector similarity |
| GET | `/api/news/timeline` | Story timeline across sources |
| GET | `/api/news/analysis` | Bias, reliability, sensationalism |
| GET | `/api/news/entities` | Entity extraction (people, places, orgs) |
| GET | `/api/news/for-you` | Personalized feed ranking |
| GET | `/api` | API root: version, endpoint map, sources, categories, cache and realtime stats |

### Search and trending

| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/api/search` | Full-text search with facets |
| GET | `/api/search/suggest` | Autocomplete suggestions |
| GET | `/api/search/stats` | Search index statistics |
| GET | `/api/trending` | Trending keywords from recent articles |

### Intelligence

| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/api/ask` | Retrieval-augmented question answering |
| POST | `/api/ask` | Same, JSON body |
| GET | `/api/translate` | Translate text across 10 languages |

### Realtime

| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/api/stream` | Server-Sent Events live feed |
| GET | `/api/stream/status` | Connected client count |
| GET | `/api/webhooks` | List registered webhooks |
| POST | `/api/webhooks` | Register a webhook |
| GET | `/api/webhooks/:id` | One webhook |
| DELETE | `/api/webhooks/:id` | Remove a webhook |
| GET | `/api/webhooks/dlq` | Dead-letter queue |
| DELETE | `/api/webhooks/dlq` | Clear the dead-letter queue |

### Video, article, weather, breaking

| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/api/videos` | Latest videos from BBC News and Al Jazeera English YouTube channels |
| GET | `/api/videos/:channel` | Videos for one channel |
| GET | `/api/video/extract` | Videos embedded in an article page |
| GET | `/api/video/download` | Direct `.mp4`/`.webm` links proxied (Range supported); YouTube/Vimeo via yt-dlp |
| GET | `/api/article` | Full article text for a source URL |
| GET | `/api/weather` | Current weather by city or lat/lon (Open-Meteo) |
| GET | `/api/weather/cities` | The 13 preset cities |
| GET | `/api/breaking` | Stories published in the last hour |

### Custom feeds

| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/api/mobile/feed` | Compact mobile-optimized feed |
| GET | `/api/bundle/home` | Multi-category bundle in one call |
| GET | `/api/country/:code` | Country-filtered feed (`bd`, `uk`, `us`, …) |
| GET | `/api/digest/daily` | Daily digest of top stories |

### Utilities and health

| Method | Endpoint | Description |
|:---|:---|:---|
| GET | `/api/images` | Image proxy with WebP/AVIF optimization |
| GET | `/api/stats` | Runtime statistics |
| GET | `/health/live` | Liveness probe |
| GET | `/health/ready` | Readiness probe |
| GET | `/health/startup` | Startup information |
| GET | `/health/metrics` | Prometheus metrics |
| GET | `/health/queues` | Queue status |

That is 40 endpoints under `/api` and 5 under `/health`.

### Query parameters — `/api/news`

| Parameter | Type | Default | Description |
|:---|:---|:---|:---|
| `cat` | string | `top` | `top`, `bangladesh`, `international`, `sports`, `tech`, `entertainment`, `politics` |
| `source` | string | — | Source id, see `/api/news/sources` |
| `lang` | string | — | `bn` or `en` |
| `q` | string | — | Keyword search |
| `limit` | int | 30 | Range 1 to 100 |
| `page` | int | 1 | Page number |
| `cursor` | string | — | Cursor-based pagination (v2) |
| `dedupe` | bool | true | Merge similar stories |
| `summary` | bool | false | Add a two-sentence summary |
| `autoCat` | bool | false | Auto-detect category |
| `translate` | string | — | Target language code (v2) |
| `format` | string | `json` | `json`, `rss`, `xml`, `csv` |

### Example requests

```bash
# Top stories
curl "http://localhost:3000/api/news?limit=10"

# Sports in Bangla, summarized
curl "http://localhost:3000/api/news?cat=sports&lang=bn&summary=true"

# Full-text search
curl "http://localhost:3000/api/search?q=cricket"

# Autocomplete
curl "http://localhost:3000/api/search/suggest?q=cri"

# Trending
curl "http://localhost:3000/api/trending?lang=bn"

# Ask AI
curl "http://localhost:3000/api/ask?q=what+happened+in+bangladesh+economy"

# Daily digest
curl "http://localhost:3000/api/digest/daily?topic=cricket"

# Country feed
curl "http://localhost:3000/api/country/bd"

# Compact mobile feed
curl "http://localhost:3000/api/mobile/feed?lang=bn"

# Multi-category bundle
curl "http://localhost:3000/api/bundle/home?cats=top,sports,tech"

# RSS format
curl "http://localhost:3000/api/news?cat=top&format=rss"

# Image proxy (WebP)
curl "http://localhost:3000/api/images?url=<url>&w=800&f=webp&q=82"

# Weather
curl "http://localhost:3000/api/weather?city=Dhaka"

# Breaking
curl "http://localhost:3000/api/breaking?minutes=60"
```

### Response schema

```json
{
  "status": true,
  "category": "sports",
  "page": 1,
  "limit": 30,
  "total": 30,
  "hasMore": true,
  "nextCursor": "https://example.com/article-30",
  "news": [
    {
      "title": "Bangladesh wins the series in final over",
      "link": "https://example.com/article",
      "description": "A thrilling finish at Mirpur...",
      "summary": "Bangladesh secured a memorable win with two balls to spare.",
      "image": "https://example.com/image.jpg",
      "pubDate": "2025-01-01T00:00:00.000Z",
      "category": "sports",
      "autoCategory": "sports",
      "source": {
        "id": "prothomalo",
        "name": "Prothom Alo",
        "nameLocal": "প্রথম আলো",
        "lang": "bn",
        "flag": "BD",
        "color": "#737373"
      },
      "duplicates": [
        {
          "title": "Alternate headline from another publisher",
          "link": "https://example.com/alt",
          "source": { "id": "dailystar", "name": "The Daily Star" }
        }
      ]
    }
  ]
}
```

### Error format

```json
{
  "status": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Query must be at least 2 characters",
    "requestId": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
    "docs": "http://localhost:3000/docs#errors"
  }
}
```

| Code | HTTP | Meaning |
|:---|:---:|:---|
| `BAD_REQUEST` | 400 | Malformed request |
| `UNAUTHORIZED` | 401 | Missing credentials |
| `FORBIDDEN` | 403 | Access denied |
| `NOT_FOUND` | 404 | Resource missing |
| `RATE_LIMITED` | 429 | Quota exceeded |
| `VALIDATION_FAILED` | 422 | Parameter validation failed |
| `TIMEOUT` | 504 | Upstream timeout |
| `UPSTREAM_ERROR` | 502 | Source fetch failed |
| `INTERNAL_ERROR` | 500 | Unexpected error |
| `SERVICE_UNAVAILABLE` | 503 | Downstream unavailable |

---

## Sources

26 publishers, defined in `src/scraper/feeds.js`.

| Publisher | Language | Region |
|:---|:---|:---|
| Prothom Alo — প্রথম আলো | Bangla | Bangladesh |
| Jugantor — যুগান্তর | Bangla | Bangladesh |
| Kaler Kantho — কালের কণ্ঠ | Bangla | Bangladesh |
| Ittefaq — ইত্তেফাক | Bangla | Bangladesh |
| Samakal — সমকাল | Bangla | Bangladesh |
| Bangladesh Pratidin — বাংলাদেশ প্রতিদিন | Bangla | Bangladesh |
| Dhaka Post — ঢাকা পোস্ট | Bangla | Bangladesh |
| The Daily Star | English | Bangladesh |
| BD News 24 | English | Bangladesh |
| Dhaka Tribune | English | Bangladesh |
| New Age | English | Bangladesh |
| Dainik Azadi — দৈনিক আজাদী | Bangla | Bangladesh |
| The Business Standard | English | Bangladesh |
| BBC Bengali — বিবিসি বাংলা | Bangla | International |
| Anandabazar — আনন্দবাজার | Bangla | International |
| ESPNcricinfo | English | Sports |
| TechCrunch | English | Tech |
| Al Jazeera | English | International |
| BBC News | English | International |
| BBC World | English | International |
| NDTV | English | India |
| Times of India | English | India |
| The Hindu | English | India |
| The Guardian | English | International |
| CNN | English | International |
| DW News | English | International |

Eight sources are blocked or fail from datacenter IPs — Cloudflare 403: Jugantor, Kaler Kantho, Bangladesh Pratidin, Dhaka Post, New Age; access denied: Anandabazar; connection reset: Ittefaq, Samakal — and the app keeps them and degrades gracefully: the other sources still serve. They work from a normal browser or Render.

---

## Architecture

### Request lifecycle

```mermaid
flowchart TB
    Client([Client request]) --> RID[Request ID<br/>assign uuid]
    RID --> VER[API version<br/>resolve from URL or header]
    VER --> DDOS[DDoS shield<br/>per-IP RPS check]
    DDOS --> RL[Rate limit<br/>tier-based quota]
    RL --> CN[Content negotiation<br/>json / rss / xml / csv]
    CN --> ROUTE[Route handler<br/>business logic]
    ROUTE --> ETAG[ETag<br/>conditional response]
    ETAG --> CC[Cache-Control<br/>public, max-age, swr]
    CC --> Response([Response])
```

### Data pipeline

```mermaid
flowchart TB
    CRON[Cron - every 5 min] --> FETCH[Parallel fetch<br/>26 sources]
    FETCH --> PARSE[Parse RSS / Atom<br/>Clean HTML<br/>Extract images]
    PARSE --> DEDUPE[Dedupe by title<br/>Jaccard clustering]
    DEDUPE --> ENRICH[Enrichment layer]
    ENRICH --> SI[Search index<br/>inverted]
    ENRICH --> VS[Vector store<br/>256-dim]
    ENRICH --> TC[Timeline<br/>clusters]
    SI --> BROADCAST[Broadcast + dispatch]
    VS --> BROADCAST
    TC --> BROADCAST
    BROADCAST --> SSE[SSE EventSource]
    BROADCAST --> WH[Webhook delivery]
    BROADCAST --> SIO[Socket.IO emit]
```

### Layered structure

```text
Client (browser, mobile, bot, CLI)
  -> Middleware (request ID, API version, DDoS, rate limit, ETag,
                 content negotiation, cache control, error handler)
  -> Service layer (search, RAG, entity, bias, timeline, related,
                    personalize, queue, SSE, webhook, image proxy)
  -> Data layer (scraper, dedupe, summarize, categorize, translate,
                 cache Redis + LRU, metrics, logger, telemetry)
```

---

## Configuration

Copy `.env.example` to `.env`.

| Variable | Default | Purpose |
|:---|:---|:---|
| `NODE_ENV` | `development` | Runtime environment |
| `PORT` | `3000` | HTTP server port |
| `LOG_LEVEL` | `info` | Pino log level |
| `API_VERSION` | `v1` | Default API version |
| `API_BASE_URL` | `http://localhost:3000` | Public URL for docs links |
| `ALLOWED_ORIGINS` | `*` | CORS whitelist |
| `REDIS_URL` | — | Optional Redis connection |
| `CACHE_TTL_MS` | `300000` | Cache TTL in milliseconds |
| `RATE_LIMIT` | `120` | Requests per minute per IP |
| `DDOS_MAX_RPS` | `300` | Requests per second before ban |
| `DDOS_BAN_MS` | `300000` | Ban duration in milliseconds |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | — | Optional OpenTelemetry endpoint |
| `OTEL_SERVICE_NAME` | `newsapi` | Service name for tracing |

---

## Deployment

| Platform | How |
|:---|:---|
| Vercel | Serverless via `api/index.js`; `vercel.json` routes `/api/*` to it and `/docs` to `public/docs.html` |
| Render | Blueprint in `render.yaml` (Node, `npm ci --omit=dev`, start `node server.js`). A manually created service ignores the Blueprint — set the start command to `node server.js` in the dashboard |
| Docker | `docker build -t newsapi .` then `docker run -p 3000:3000 --env-file .env newsapi` |
| Any Node host | `npm ci --omit=dev && node server.js`, Node 20+ |

---

## Project Structure

```text
NewsAPI/
├── server.js                  HTTP server + Socket.IO attach
├── src/
│   ├── app.js                 Express app, middleware stack, mounts
│   ├── config/env.js          Environment accessor
│   ├── lib/                   logger, errors, cache (Redis + LRU), telemetry
│   ├── middleware/            requestId, apiVersion, ddos, errorHandler,
│   │                          contentNegotiation, etag, cacheControl
│   ├── services/              search, rag, entity, bias, timeline, related,
│   │                          personalize, queue, sse, webhook, imageProxy,
│   │                          metrics, embeddings, vectorStore, textRank,
│   │                          fetchValidatedUrl
│   ├── routes/                news (+ news-v1 / news-v2), search, trending,
│   │                          translate, ask, stream, webhooks, images,
│   │                          stats, mobile, bundle, country, digest,
│   │                          video, article, weather, breaking, health,
│   │                          versioned, index
│   └── scraper/               feeds, scraper, dedupe, summarize, categorize,
│                              trending, translate, formats, article, videos
├── public/
│   ├── index.html             Reader UI
│   ├── docs.html              API documentation page
│   ├── logo.png               Brand mark
│   ├── preview.png            Social preview (1200x630)
│   └── vendor/                sileo-toast, gooey-search-tabs (MIT)
├── docs/
│   └── banner.png             README hero banner
├── api/index.js               Vercel serverless entry
├── Dockerfile                 node:20-alpine + ffmpeg + yt-dlp
├── docker-compose.yml         API + Redis
├── render.yaml                Render Blueprint
├── vercel.json                Vercel routing
├── .env.example
├── LICENSE                    MIT
└── tests/api.test.js          26 tests (jest + supertest)
```

---

## Technical Internals

| Area | How it works |
|:---|:---|
| Fetching | Axios with retry (`axios-retry`), parallel fetch of all feeds on a 5-minute cron; Cheerio parses RSS/Atom |
| Dedupe | Jaccard similarity on titles clusters the same story across publishers; duplicates are attached to the canonical item |
| Search | Inverted index built from fetched articles; fuzzy prefix matching; falls back to a live fetch when the index is empty on a fresh boot |
| Vectors | 256-dim hash-based embeddings, cosine similarity in an in-memory vector store |
| Summaries | TextRank extractive summarization, two sentences |
| Entities and bias | `compromise` NLP for entity extraction; a rules-based reliability and sensationalism scorer |
| Translation | Translation proxy used by `/api/translate` and the v2 `?translate=` parameter |
| Cache | Redis when `REDIS_URL` is set, LRU in-memory fallback; ETag and `Cache-Control: public, max-age=60, stale-while-revalidate=300` on `/api` |
| Realtime | SSE broadcast on new stories, webhook dispatch with HMAC signing and exponential backoff, Socket.IO `news` events |
| Images | Sharp-based proxy, WebP/AVIF conversion, width and quality parameters |
| Video download | Direct `.mp4`/`.webm` links are proxied with Range support; YouTube/Vimeo go through `yt-dlp -g` resolve-then-stream, and a failure returns 502 with yt-dlp's real error, never an empty 200 |
| Article extraction | Host allowlist is the configured news sources plus YouTube/Vimeo only, so the endpoint cannot be used as an open proxy |
| Observability | Pino structured logs, Prometheus registry, OpenTelemetry bootstrap when an OTLP endpoint is set |

---

## Limits and Honest Notes

| Limit | Detail |
|:---|:---|
| No verified live deployment | Both deployment URLs named in earlier docs returned 404 on 2026-12-01; verify your own deploy before sharing a demo link |
| Cloudflare-blocked sources | 8 of 26 sources return 403 or fail from datacenter IPs; they degrade gracefully but may be missing from feeds served from those IPs |
| YouTube + yt-dlp | From some shared egress IPs YouTube answers yt-dlp with "Sign in to confirm you're not a bot"; on Render it resolves normally |
| Open-Meteo rate limits | The weather endpoint returns 502 with a clear message if Open-Meteo rate-limits the shared egress IP |
| Video channels | Only the BBC News and Al Jazeera English YouTube channel IDs verified live are listed |
| No auth | The API is open by design; put it behind your own auth or allowlist if you expose it publicly |
| Docker Compose | `docker-compose.yml` at the repo root runs the API + Redis: `docker compose up` |

### Responsible use

News content belongs to its publishers. This API re-serves public RSS feeds with attribution to the source; check each publisher's terms before redistributing at scale. The article and video-download endpoints are allowlisted to news sources and YouTube/Vimeo so they cannot be used as an open proxy — keep it that way, and respect robots and rate limits of the sources you poll.

---

## Changelog

### 4.0.1 — 2026-12-04

- SSRF guard on image/video/article fetch (`src/services/fetchValidatedUrl.js`), admin-key auth on webhooks.
- `docker-compose.yml` moved out of `.github/workflows` to the repo root (it was failing CI with no jobs).
- Formatting normalized across all files (trailing whitespace, line endings).

### 4.0.0 — 2026-11-30

- Sources grew from 17 to 25, all verified live: Al Jazeera, BBC News, BBC World, NDTV, Times of India, The Hindu, The Guardian, CNN, DW News.
- Fixed the Dhaka Tribune feed URL (`/feed/` with trailing slash); replaced the dead Cricbuzz feed with ESPNcricinfo; removed VOA Bangla (its API returns `Invalid url` on every path tried).
- Implemented endpoints the UI called but that never existed: `/api/news/related`, `/timeline`, `/analysis`, `/entities`, `/for-you`; v2 `?autoCat=true` and `?translate=bn` now actually work; v1 `total` is now the real total, with `hasMore`.
- Added video news and downloads (`/api/videos`, `/api/video/extract`, `/api/video/download`), full article extraction, weather, and breaking news.
- Fixed the Socket.IO live pill (no server was ever attached; the UI shadowed the global `io`), search cold-start on fresh boot, and the missing `test` script — 16/16 tests pass.
- Added `render.yaml`.

Earlier history is in the git log.

---

## Roadmap

| Status | Feature |
|:---|:---|
| Shipped | Multi-source aggregation with 26 publishers |
| Shipped | Redis + LRU hybrid cache |
| Shipped | Full-text search with autocomplete |
| Shipped | Ask AI — retrieval-augmented question answering |
| Shipped | Entity extraction, bias scoring, sentiment |
| Shipped | Server-Sent Events and webhook delivery |
| Shipped | HMAC-signed webhooks with dead-letter queue |
| Shipped | On-the-fly image optimization |
| Shipped | Prometheus metrics and health probes |
| Shipped | API versioning with deprecation policy |
| Planned | User accounts and authentication |
| Planned | Cloud push notifications |
| Planned | GraphQL endpoint |
| Planned | Native iOS and Android clients |
| Planned | Self-hosted vector database backend |
| Planned | Fine-tuned Bangla summarization model |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit with a conventional message (`feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`)
4. Make sure `npm test` passes
5. Open a pull request

---

## License
Copyright (C) 2026 Raihan A. (raihan-rifat07).
Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See LICENSE for the full text.

---

<p align="center">
  <strong>NewsAPI</strong>
  <br>
  A multi-source Bangla and English news aggregation API.
  <br><br>
  <a href="https://github.com/raihan-rifat07/NewsAPI">GitHub Repository</a>
  <br>
  <sub>Built with Node.js · Express · Socket.IO</sub>
</p>
