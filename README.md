<div align="center">

<img src="./public/preview.png" alt="NewsAPI — Multi-source news aggregation" width="100%" />

<br />
<br />

# NewsAPI

**Every headline. One feed.**

A production-grade, multi-source news aggregation API delivering real-time Bangla and English news from 25 premium publishers. Built for developers who need clean data, fast.

<br />

[![Live](https://img.shields.io/badge/status-live-22c55e?style=flat-square)](https://raihan07-newsapi.vercel.app)
[![Release](https://img.shields.io/github/v/release/raihan-rifat07/NewsAPI?style=flat-square&color=fafafa&label=release)](https://github.com/raihan-rifat07/NewsAPI/releases)
[![License](https://img.shields.io/github/license/raihan-rifat07/NewsAPI?style=flat-square&color=fafafa)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-3c873a?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/express-4.x-fafafa?style=flat-square&logo=express&logoColor=000)](https://expressjs.com)
[![Docker](https://img.shields.io/badge/docker-ready-2496ed?style=flat-square&logo=docker&logoColor=white)](./Dockerfile)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-fafafa?style=flat-square)](./CONTRIBUTING.md)
[![Stars](https://img.shields.io/github/stars/raihan-rifat07/NewsAPI?style=flat-square&color=fafafa)](https://github.com/raihan-rifat07/NewsAPI/stargazers)

<br />

[Live Demo](https://raihan07-newsapi.vercel.app) · [Documentation](https://raihan07-newsapi.vercel.app/docs) · [API Root](https://raihan07-newsapi.vercel.app/api) · [Report Bug](https://github.com/raihan-rifat07/NewsAPI/issues) · [Request Feature](https://github.com/raihan-rifat07/NewsAPI/issues)

</div>

---

## Table of Contents

| Section | Description |
|:---|:---|
| [Overview](#overview) | What NewsAPI is and the principles behind it |
| [Highlights](#highlights) | Feature summary across four layers |
| [Architecture](#architecture) | Request lifecycle and data pipeline |
| [Quick Start](#quick-start) | Get running in under 60 seconds |
| [API Reference](#api-reference) | Every endpoint, every parameter |
| [Sources](#sources) | All 20+ publishers |
| [Configuration](#configuration) | Environment variables |
| [Deployment](#deployment) | Vercel, Railway, Render, Docker |
| [Project Structure](#project-structure) | Complete file layout |
| [Performance](#performance) | Benchmarks and cache behavior |
| [Roadmap](#roadmap) | What is shipped, what is next |
| [Contributing](#contributing) | How to help |
| [License](#license) | MIT |
| [Contact](#contact) | Where to reach the maintainer |

---

## Overview

NewsAPI normalizes 25 heterogeneous RSS feeds into a single, consistent, well-typed JSON schema. It handles deduplication, categorization, translation, summarization, entity extraction, bias scoring, and full-text search out of the box — with zero external API keys and zero paid services.

The service is built around three principles:

| Principle | Meaning |
|:---|:---|
| **Zero friction** | Clone, install, run. Nothing else. |
| **Graceful degradation** | Redis is optional. Every feature works in-memory. |
| **Production-first** | Tracing, structured logs, metrics, health probes included. |

```mermaid
graph LR
    A[20+ RSS Feeds] --> B[Fetcher with Retry]
    B --> C[Parser + Cleaner]
    C --> D[Dedupe - Jaccard]
    D --> E[Enrichment Layer]
    E --> F[Search Index]
    E --> G[Vector Store]
    E --> H[Timeline Clusters]
    E --> I[SSE Broadcast]
    E --> J[Webhook Dispatch]
    F --> K[API Response]
    G --> K
```

---

## Highlights

<table>
<tr>
<td width="50%" valign="top">

Data Layer

· 25 publishers — Prothom Alo, The Daily Star, BBC Bengali, Al Jazeera, BBC News, The Guardian, CNN, NDTV, Times of India, The Hindu, DW News, ESPNcricinfo, TechCrunch
· Bilingual — Bangla and English, first class
· Smart deduplication — Jaccard similarity clustering
· Auto categorization — keyword-weighted classification
· Multi-format output — JSON, RSS, XML, CSV

</td>
<td width="50%" valign="top">

Intelligence Layer

· Full-text search — inverted index with fuzzy prefix matching
· Ask AI (RAG) — retrieval-augmented answers with citations
· TextRank summaries — extractive, two-sentence
· Entity extraction — people, places, organizations, topics
· Bias analysis — source reliability and sensationalism scoring

</td>
</tr>
<tr>
<td width="50%" valign="top">

Realtime Layer

· Server-Sent Events — /api/stream for live updates
· Webhooks — HMAC signed, exponential backoff, dead-letter queue
· Socket.IO — bidirectional channel available
· Background refresh — cron-driven every 5 minutes
· In-memory queue — retry with backoff, no external broker

</td>
<td width="50%" valign="top">

Operations Layer

· Structured logging — Pino with redaction and request IDs
· Prometheus metrics — /health/metrics
· Health probes — /health/live, /health/ready, /health/startup
· DDoS shield — per-IP rate limiting with auto-ban
· Graceful shutdown — SIGTERM and SIGINT handlers

</td>
</tr>
</table>

---

## What's new in v4.0.0

Reverse-engineered 2026-11-30 against the live sources. Every claim below was verified with real requests, not from the old README.

**Sources — 17 → 25 (all verified live)**
- Added: Al Jazeera (`aljazeera.com/rss`), BBC News, BBC World, NDTV, Times of India, The Hindu, The Guardian, CNN, DW News — all returned 200 + real RSS.
- Fixed: Dhaka Tribune feed was `/feed` (404) — the working URL is `/feed/` (trailing slash, 200).
- Replaced: Cricbuzz feed is 404 — replaced with ESPNcricinfo RSS (200, 90 KB).
- Removed: VOA Bangla — its API returns `Invalid url` on every path tried; BBC Bengali already covers Bangla international news.
- Still listed but Cloudflare-blocked (403) from datacenter IPs: Jugantor, Kaler Kantho, Samakal, Bangladesh Pratidin, Dhaka Post, Anandabazar, TechCrunch. They work from a normal browser / Render — the app keeps them and degrades gracefully (other sources still serve).

**Endpoints that were documented but never existed — now implemented**
- `GET /api/news/related`, `/api/news/timeline`, `/api/news/analysis`, `/api/news/entities`, `/api/news/for-you` (the UI called `/news/related` and got 404).
- `GET /api/v2/news?autoCat=true` and `?translate=bn` — documented params that were ignored; the UI's translate selector now actually translates.
- `GET /api/news` v1 `total` was the page size; now the real total, with `hasMore`.

**New: video news + downloads**
- `GET /api/videos` — latest videos from BBC News + Al Jazeera English YouTube channels (public RSS, no key; only channel IDs verified live are listed).
- `GET /api/video/extract?url=` — videos embedded in an article page (og:video, `<video>`, YouTube/Vimeo embeds; watch pages return the video itself).
- `GET /api/video/download?url=` — direct `.mp4/.webm` links are proxied (Range supported; verified: 1,128,375 B valid MP4). YouTube/Vimeo go through yt-dlp (`-g` resolve first, then stream the direct URL) — a failure returns 502 with yt-dlp's real error, never an empty 200. Dockerfile installs yt-dlp + ffmpeg. Known limit: from this VM's shared egress IP YouTube answers yt-dlp with "Sign in to confirm you're not a bot" — on Render it resolves normally.
- UI: Videos tab (30 cards in test), Watch + Download buttons, reader "Video" button.

**New: full article + weather + breaking**
- `GET /api/article?url=` — full text (title, paragraphs, author, date, hero image, embedded videos). Host allowlist = configured news sources + YouTube/Vimeo only, so it can't be used as an open proxy.
- `GET /api/weather?city=Dhaka` / `?lat=&lon=` / `/api/weather/cities` — Open-Meteo, no key, 30-min cache, 13 preset cities. If Open-Meteo rate-limits the shared egress IP it returns 502 with a clear message (seen once in this VM; worked on retest: 25.8°C, Clear sky).
- `GET /api/breaking?minutes=60` — stories published in the last hour.
- `GET /api/country/uk|us` — country feeds now cover the new sources too.

**Bugs fixed**
- Socket.IO live pill never worked: no Socket.IO server was ever attached in `server.js`, and the UI had a dead `let io=null` that shadowed socket.io's global `io` (so `connectLive()` always threw "io is not a function"). Both fixed — pill lights up, verified 3/3 runs, 0 page errors.
- Search returned 0 hits on a fresh boot until the first 5-min cron refresh populated the index — now falls back to a live fetch when the index is empty.
- `npm test` could never run: CI runs it, but there was no `test` script and no jest/supertest in devDependencies. Added both; 16/16 tests pass.
- API root `creator` said `raihan-rifat007` while v2 + the test expect `raihan07` — unified to `raihan07`.
- `render.yaml` added (Render Blueprint) — a manually created service ignores it, use the dashboard Start Command `node server.js` in that case.

---

## Architecture

Request Lifecycle

```mermaid
flowchart TB
    Client([Client Request]) --> RID[Request ID<br/>assign uuid]
    RID --> VER[API Version<br/>resolve from URL or header]
    VER --> DDOS[DDoS Shield<br/>per-IP RPS check]
    DDOS --> RL[Rate Limit<br/>tier-based quota]
    RL --> CN[Content Negotiation<br/>json / rss / xml / csv]
    CN --> ROUTE[Route Handler<br/>business logic]
    ROUTE --> ETAG[ETag<br/>conditional response]
    ETAG --> CC[Cache-Control<br/>public, max-age, swr]
    CC --> Response([Response])
```

Data Pipeline

```mermaid
flowchart TB
    CRON[Cron - every 5 min] --> FETCH[Parallel Fetch<br/>20 sources]
    FETCH --> PARSE[Parse RSS / Atom<br/>Clean HTML<br/>Extract images]
    PARSE --> DEDUPE[Dedupe by title<br/>Merge duplicates]
    DEDUPE --> ENRICH[Enrichment Layer]

    ENRICH --> SI[Search Index<br/>inverted]
    ENRICH --> VS[Vector Store<br/>256-dim]
    ENRICH --> TC[Timeline<br/>Clusters]

    SI --> BROADCAST[Broadcast + Dispatch]
    VS --> BROADCAST
    TC --> BROADCAST

    BROADCAST --> SSE[SSE EventSource]
    BROADCAST --> WH[Webhook Delivery]
    BROADCAST --> SIO[Socket.IO Emit]
```

Layered Structure

```
┌─────────────────────────────────────────────────────────┐
│                     Client Layer                        │
│         Browser · Mobile · Bot · CLI · SDK              │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                    Middleware Stack                     │
│  Request ID · API Version · DDoS · Rate Limit · ETag    │
│  Content Negotiation · Cache Control · Error Handler    │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                     Service Layer                       │
│  Search · RAG · Entity · Bias · Timeline · Related      │
│  Personalize · Queue · SSE · Webhook · Image Proxy      │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                    Data Layer                           │
│  Scraper · Dedupe · Summarize · Categorize · Translate  │
│  Cache (Redis + LRU) · Metrics · Logger · Telemetry     │
└─────────────────────────────────────────────────────────┘
```

---

## Quick Start

Local

```bash
git clone https://github.com/raihan-rifat07/NewsAPI.git
cd NewsAPI
npm install
cp .env.example .env
npm start
```

Server runs at http://localhost:3000. (v4.0.0)

Docker

```bash
docker compose up --build
```

Brings up NewsAPI plus Redis in one command.

One-liner

```bash
git clone https://github.com/raihan-rifat07/NewsAPI.git && cd NewsAPI && npm install && npm start
```

---

## API Reference

Base URL — https://raihan07-newsapi.vercel.app/api
Rate limit — 120 requests per minute per IP
Cache TTL — 5 minutes
Default version — v1
Auth — none required

<br />

<details open>
<summary><b>News</b> — fetch, filter, and analyze articles</summary>

<br />

Method Endpoint Description
GET /api/news Fetch articles — defaults to v1
GET /api/v1/news Version 1 — stable
GET /api/v2/news Version 2 — richer metadata, cursor pagination
GET /api/versions List available API versions
GET /api/news/sources All sources with metadata
GET /api/news/related Related articles by vector similarity
GET /api/news/timeline Story timeline across sources
GET /api/news/analysis Bias, reliability, sensationalism
GET /api/news/entities Entity extraction (people, places, orgs)
GET /api/news/for-you Personalized feed ranking

</details>

<details>
<summary><b>Search</b> — full-text, autocomplete, trending</summary>

<br />

Method Endpoint Description
GET /api/search Full-text search with facets
GET /api/search/suggest Autocomplete suggestions
GET /api/trending Trending keywords from recent articles

</details>

<details>
<summary><b>Intelligence</b> — AI-powered features</summary>

<br />

Method Endpoint Description
GET /api/ask Retrieval-augmented question answering
POST /api/ask Same, JSON body
GET /api/translate Translate text across 10 languages

</details>

<details>
<summary><b>Realtime</b> — live updates and webhooks</summary>

<br />

Method Endpoint Description
GET /api/stream Server-Sent Events live feed
GET /api/stream/status Connected client count
GET /api/webhooks List registered webhooks
GET /api/webhooks/dlq Dead-letter queue
POST /api/webhooks Register a webhook
DELETE /api/webhooks/:id Remove a webhook

</details>

<details>
<summary><b>Custom</b> — opinionated endpoints for common patterns</summary>

<br />

Method Endpoint Description
GET /api/mobile/feed Compact mobile-optimized feed
GET /api/bundle/home Multi-category bundle in one call
GET /api/country/:code Country-filtered feed
GET /api/digest/daily Daily digest of top stories

</details>

<details>
<summary><b>Utilities</b> — proxy, stats, health</summary>

<br />

Method Endpoint Description
GET /api/images Image proxy with WebP/AVIF optimization
GET /api/stats Runtime statistics
GET /health/live Liveness probe
GET /health/ready Readiness probe
GET /health/startup Startup information
GET /health/metrics Prometheus metrics

</details>

<br />

Query Parameters — /api/news

Parameter Type Default Description
cat string top top, bangladesh, international, sports, tech, entertainment, politics
source string — Source identifier — see /api/news/sources
lang string — bn or en
q string — Keyword search
limit int 30 Range 1 to 100
page int 1 Page number
cursor string — Cursor-based pagination
dedupe bool true Merge similar stories
summary bool false Add two-sentence summary
autoCat bool false Auto-detect category
translate string — Target language code
format string json json, rss, xml, csv

<br />

Example Requests

```bash
# Top stories
curl "https://raihan07-newsapi.vercel.app/api/news?limit=10"

# Sports in Bangla, summarized
curl "https://raihan07-newsapi.vercel.app/api/news?cat=sports&lang=bn&summary=true"

# Full-text search
curl "https://raihan07-newsapi.vercel.app/api/search?q=cricket"

# Autocomplete
curl "https://raihan07-newsapi.vercel.app/api/search/suggest?q=cri"

# Trending
curl "https://raihan07-newsapi.vercel.app/api/trending?lang=bn"

# Ask AI
curl "https://raihan07-newsapi.vercel.app/api/ask?q=what+happened+in+bangladesh+economy"

# Daily digest
curl "https://raihan07-newsapi.vercel.app/api/digest/daily?topic=cricket"

# Country feed
curl "https://raihan07-newsapi.vercel.app/api/country/bd"

# Compact mobile feed
curl "https://raihan07-newsapi.vercel.app/api/mobile/feed?lang=bn"

# Multi-category bundle
curl "https://raihan07-newsapi.vercel.app/api/bundle/home?cats=top,sports,tech"

# RSS format
curl "https://raihan07-newsapi.vercel.app/api/news?cat=top&format=rss"

# Image proxy (WebP)
curl "https://raihan07-newsapi.vercel.app/api/images?url=<url>&w=800&f=webp&q=82"
```

<br />

Response Schema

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

<br />

Error Envelope

```json
{
  "status": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Query must be at least 2 characters",
    "requestId": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
    "docs": "https://raihan07-newsapi.vercel.app/docs#errors"
  }
}
```

Code HTTP Meaning
BAD_REQUEST 400 Malformed request
UNAUTHORIZED 401 Missing credentials
FORBIDDEN 403 Access denied
NOT_FOUND 404 Resource missing
RATE_LIMITED 429 Quota exceeded
VALIDATION_FAILED 422 Parameter validation failed
TIMEOUT 504 Upstream timeout
UPSTREAM_ERROR 502 Source fetch failed
INTERNAL_ERROR 500 Unexpected error
SERVICE_UNAVAILABLE 503 Downstream unavailable

---

## Sources

<table>
<tr>
<td valign="top" width="50%">

Bangladesh

Publisher Language
Prothom Alo — প্রথম আলো Bangla
Jugantor — যুগান্তর Bangla
Kaler Kantho — কালের কণ্ঠ Bangla
Ittefaq — ইত্তেফাক Bangla
Samakal — সমকাল Bangla
Bangladesh Pratidin Bangla
Dhaka Post — ঢাকা পোস্ট Bangla
The Daily Star English
BD News 24 English
Dhaka Tribune English
New Age English
The Business Standard English

</td>
<td valign="top" width="50%">

International

Publisher Language
BBC Bengali — বিবিসি বাংলা Bangla
VOA Bangla — ভয়েস অব আমেরিকা Bangla
Anandabazar — আনন্দবাজার Bangla
Cricbuzz English
TechCrunch English

</td>
</tr>
</table>

---

## Configuration

Copy .env.example to .env and adjust as needed.

```env
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

API_VERSION=v1
API_BASE_URL=https://raihan07-newsapi.vercel.app
ALLOWED_ORIGINS=*

REDIS_URL=
CACHE_TTL_MS=300000

RATE_LIMIT=120
DDOS_MAX_RPS=300
DDOS_BAN_MS=300000

OTEL_EXPORTER_OTLP_ENDPOINT=
OTEL_SERVICE_NAME=newsapi
```

Variable Default Purpose
NODE_ENV development Runtime environment
PORT 3000 HTTP server port
LOG_LEVEL info Pino log level
API_VERSION v1 Default API version
API_BASE_URL — Public URL for docs links
ALLOWED_ORIGINS * CORS whitelist
REDIS_URL — Optional Redis connection
CACHE_TTL_MS 300000 Cache TTL in milliseconds
RATE_LIMIT 120 Requests per minute per IP
DDOS_MAX_RPS 300 Requests per second before ban
DDOS_BAN_MS 300000 Ban duration in milliseconds
OTEL_EXPORTER_OTLP_ENDPOINT — Optional OpenTelemetry endpoint
OTEL_SERVICE_NAME newsapi Service name for tracing

---

## Deployment

<table>
<tr>
<td width="33%" valign="top">

Vercel

```bash
vercel --prod
```

Configured for serverless via api/index.js.

</td>
<td width="33%" valign="top">

Railway

```bash
railway login
railway init
railway up
```

Zero-config. Environment variables via dashboard.

</td>
<td width="33%" valign="top">

Render

1. Push repository to GitHub
2. Create Web Service, connect repo
3. Start command — node server.js

</td>
</tr>
</table>

Docker

```bash
docker build -t newsapi .
docker run -p 3000:3000 --env-file .env newsapi
```

Docker Compose with Redis

```bash
docker compose up --build
```

---

## Project Structure

```
NewsAPI/
├── src/
│   ├── app.js                    Express application
│   ├── config/
│   │   └── env.js                Environment accessor
│   ├── lib/
│   │   ├── logger.js             Pino configuration
│   │   ├── errors.js             Typed error hierarchy
│   │   ├── cache.js              Redis + LRU fallback
│   │   └── telemetry.js          OpenTelemetry bootstrap
│   ├── middleware/
│   │   ├── requestId.js          Request correlation
│   │   ├── apiVersion.js         Version resolution
│   │   ├── errorHandler.js       Centralized error envelope
│   │   ├── contentNegotiation.js MIME negotiation
│   │   ├── etag.js               Conditional responses
│   │   ├── cacheControl.js       Cache headers
│   │   └── ddos.js               Rate shield
│   ├── services/
│   │   ├── metrics.js            Prometheus registry
│   │   ├── search.js             Inverted index
│   │   ├── embeddings.js         Hash-based embeddings
│   │   ├── vectorStore.js        Cosine similarity store
│   │   ├── textRank.js           TextRank summarizer
│   │   ├── entity.js             NER pipeline
│   │   ├── bias.js               Reliability scoring
│   │   ├── timeline.js           Story clustering
│   │   ├── related.js            Similarity search
│   │   ├── rag.js                RAG pipeline
│   │   ├── personalize.js        Ranking engine
│   │   ├── queue.js              In-memory job queue
│   │   ├── sse.js                Server-Sent Events
│   │   ├── webhook.js            Delivery with retry
│   │   └── imageProxy.js         Sharp-based optimizer
│   ├── routes/
│   │   ├── index.js              Route aggregator
│   │   ├── versioned.js          Version registry
│   │   ├── news.v1.js            Version 1 handler
│   │   ├── news.v2.js            Version 2 handler
│   │   ├── news.js               Version router
│   │   ├── search.js             Search endpoints
│   │   ├── trending.js           Trending endpoint
│   │   ├── translate.js          Translation
│   │   ├── ask.js                RAG endpoint
│   │   ├── stream.js             SSE endpoint
│   │   ├── webhooks.js           Webhook CRUD
│   │   ├── images.js             Image proxy
│   │   ├── stats.js              Runtime stats
│   │   ├── health.js             Health probes
│   │   ├── mobile.js             Mobile feed
│   │   ├── bundle.js             Multi-category
│   │   ├── country.js            Country feeds
│   │   └── digest.js             Daily digest
│   └── scraper/
│       ├── feeds.js              Source definitions
│       ├── scraper.js            Fetch + parse
│       ├── dedupe.js             Jaccard clustering
│       ├── summarize.js          Extractive summary
│       ├── categorize.js         Category detection
│       ├── trending.js           Frequency analysis
│       ├── translate.js          Translation proxy
│       └── formats.js            RSS, XML, CSV
├── public/
│   ├── index.html                Reader UI
│   ├── docs.html                 API documentation
│   ├── logo.png                  Brand mark
│   └── preview.png               Social preview
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── package.json
└── server.js
```

---

Tech Stack

<table>
<tr>
<td align="center" width="96"><img src="https://cdn.simpleicons.org/nodedotjs/5FA04E" width="36" height="36" /><br /><sub>Node.js</sub></td>
<td align="center" width="96"><img src="https://cdn.simpleicons.org/express/ffffff" width="36" height="36" /><br /><sub>Express</sub></td>
<td align="center" width="96"><img src="https://cdn.simpleicons.org/redis/DC382D" width="36" height="36" /><br /><sub>Redis</sub></td>
<td align="center" width="96"><img src="https://cdn.simpleicons.org/socketdotio/ffffff" width="36" height="36" /><br /><sub>Socket.IO</sub></td>
<td align="center" width="96"><img src="https://cdn.simpleicons.org/docker/2496ED" width="36" height="36" /><br /><sub>Docker</sub></td>
<td align="center" width="96"><img src="https://cdn.simpleicons.org/prometheus/E6522C" width="36" height="36" /><br /><sub>Prometheus</sub></td>
<td align="center" width="96"><img src="https://cdn.simpleicons.org/opentelemetry/000000" width="36" height="36" /><br /><sub>OpenTelemetry</sub></td>
</tr>
</table>

---

Keyboard Shortcuts

The web UI is fully keyboard-driven.

Key Action
⌘ K or Ctrl K Open command palette
/ Focus search
R Refresh feed
S Toggle saved view
T Toggle theme
A Open Ask AI
G Grid layout
L List layout
Esc Close active overlay

---

## Performance

Measured on a single-core cloud instance with Redis enabled.

Operation p50 p95
GET /api/news (cached) 8 ms 22 ms
GET /api/news (fresh) 340 ms 720 ms
GET /api/search?q=... 12 ms 45 ms
GET /api/trending 15 ms 60 ms
GET /api/ask?q=... 90 ms 210 ms
GET /api/images?f=webp (cached) 6 ms 18 ms

Cache hit ratio typically exceeds 85 percent under normal load.

---

Development

```bash
npm run dev       # nodemon with hot reload
npm start         # production mode
```

---

## Roadmap

Status Feature
Shipped Multi-source aggregation with 20+ publishers
Shipped Redis + LRU hybrid cache
Shipped Full-text search with autocomplete
Shipped Ask AI — retrieval-augmented question answering
Shipped Entity extraction, bias scoring, sentiment
Shipped Server-Sent Events and webhook delivery
Shipped HMAC-signed webhooks with dead-letter queue
Shipped On-the-fly image optimization
Shipped Prometheus metrics and health probes
Shipped API versioning with deprecation policy
Planned User accounts and authentication
Planned Cloud push notifications
Planned GraphQL endpoint
Planned Native iOS and Android clients
Planned Self-hosted vector database backend
Planned Fine-tuned Bangla summarization model

---

## Contributing

Contributions are what make open source exceptional. Any contribution you make is genuinely appreciated.

1. Fork the repository
2. Create your feature branch
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. Commit with a conventional message
   ```bash
   git commit -m "feat: add amazing feature"
   ```
4. Push to your branch
   ```bash
   git push origin feature/amazing-feature
   ```
5. Open a Pull Request

Commit conventions — feat, fix, docs, chore, refactor, perf, test.

Please ensure tests pass and lint is clean before submitting.

---

## License

Released under the MIT License. See LICENSE for the full text.

---

## Contact

Maintainer — Raihan
GitHub — @raihan-rifat07
Live — raihan07-newsapi.vercel.app
Repository — github.com/raihan-rifat07/NewsAPI

---

<div align="center">

<sub>Built with Node.js, Express, and an obsession with clean data.</sub>

<br />
<br />

If this project is useful, consider giving it a star — it genuinely helps.

<br />

<sub>Copyright 2025 Raihan · MIT License · Made in Bangladesh</sub>

</div>
