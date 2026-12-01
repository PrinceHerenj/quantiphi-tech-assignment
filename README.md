# The Quantiphi Wire — Personalized News Aggregator

A full-stack news aggregator built for a timed engineering evaluation. It aggregates
multiple news providers, normalizes everything into one article contract, and layers
server-side AI features on top: 3-bullet extractive summarization, grounded
"Ask This Article" Q&A, and a "For You" affinity engine. The React frontend is a thin
presentation layer — **all filtering, pagination, ranking, summarization, and
persistence happen on the backend**.

---

## ⚡ Reviewer Quick Start — read this first (port behavior)

**The backend adapts its port automatically; the frontend does not discover it.**

The backend prefers `PORT` from `.env` (default **5000**). If that port is occupied —
most commonly on **macOS, where AirPlay Receiver permanently listens on 5000** — it
automatically increments (`5001`, `5002`, …) and keeps starting. Watch its log:

```text
[server] port 5000 in use, trying 5001
[server] listening on http://localhost:5001
```

The Vite proxy defaults to `http://localhost:5000` and is **not** port-discovering, so:

1. **Start the backend** and note its `listening on http://localhost:<port>` line:
   ```bash
   cd backend && npm install && npm run dev
   ```
2. **Start the frontend**:
   - If the backend reported **5000**, no proxy override is needed:
     ```bash
     cd frontend && npm install && npm run dev
     ```
   - If the backend reported **another port** (e.g. 5001), point the proxy at it:
     ```bash
     cd frontend && BACKEND_URL=http://localhost:5001 npm run dev
     ```
     or, from the repo root, add a local, gitignored `frontend/.env`:
     ```bash
     echo 'BACKEND_URL=http://localhost:5001' > frontend/.env
     ```
     (This repo's local checkout already has that file for the AirPlay case; it does
     not travel with the repository.)
3. **Verify** the API on the backend's actual port:
   ```bash
   curl http://localhost:5000/api/health   # or :5001 if it fell back
   # => {"status":"ok","dbConnected":true,"dbMode":"memory","totalArticles":32,...}
   ```
   Then open **http://localhost:5173**.

On Linux, Windows, or any machine where port 5000 is free, **no configuration is
needed** — both processes default to 5000. If you set a custom `PORT` in the root
`.env`, also set `BACKEND_URL` to match, because the frontend reads only
`frontend/.env` or shell environment variables (not the root `.env`).

---

## 1. Architecture

```mermaid
flowchart LR
    subgraph Sources
        N[NewsAPI<br/>NEWS_API_KEY]
        G[GNews<br/>GNEWS_API_KEY]
        C[Curated Corpus<br/>32 articles]
    end

    subgraph Backend["Express Backend :5000"]
        A[AggregationService<br/>normalize · dedupe · cache]
        S[SummarizerService<br/>TF-IDF 3 bullets]
        Q[ArticleQAService<br/>grounded answers]
        P[PersonalizerService<br/>For You ranking]
        U[UserStateService]
    end

    subgraph DB
        M[(MongoDB<br/>or mongodb-memory-server)]
    end

    subgraph Frontend["React + Vite :5173"]
        F[Infinite Scroll Feed]
        T[Sticky Category Tabs]
        R[Reading Modal + Ask Chat]
    end

    N --> A
    G --> A
    C --> A
    A -->|GET /api/articles| F
    F -->|POST summarize| S
    S --> A
    R -->|POST ask| Q
    Q --> A
    P --> U
    U --> M
    A -->|/api/articles?category=For You| P
    T --> F
    F --> R
```

### Request flow
1. The frontend calls `GET /api/articles` with category, page, limit, and search.
2. `AggregationService` refreshes all enabled adapters (5-minute memory cache),
   normalizes each article, deduplicates by SHA-256 id and normalized title, sorts
   by recency, and applies server-side filtering + pagination.
3. `For You`, `Bookmarks`, and `History` are resolved against MongoDB state and the
   personalizer before pagination.
4. `Summarize` and `Ask` resolve the article by id and run the server-side NLP
   services (with realistic simulated latency).

---

## 2. Project Structure

```text
/
├── backend/
│   ├── src/
│   │   ├── adapters/          # NewsAPI, GNews, Curated fallback
│   │   ├── config/            # Resilient MongoDB connection
│   │   ├── data/              # 32-article curated corpus
│   │   ├── models/            # Mongoose UserState
│   │   ├── routes/            # health, articles, user
│   │   ├── services/          # Aggregation, Summarizer, QA, Personalizer, UserState
│   │   ├── app.js             # Express app factory
│   │   └── server.js          # Boot + graceful shutdown
│   ├── tests/                 # node --test integration & unit tests
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js      # Thin fetch wrapper
│   │   ├── components/        # Navbar, CategoryBar, ArticleCard, ReadingModal, AskArticleBox
│   │   ├── utils/format.js
│   │   └── App.jsx
│   └── vite.config.js         # /api proxy → :5000 (BACKEND_URL override)
├── .env.example
└── README.md
```

---

## 3. Setup

### Prerequisites
- Node.js 20+ (developed on Node 26)
- npm 10+
- MongoDB **optional** — the server falls back to `mongodb-memory-server` automatically.

```bash
# 1. Backend
cd backend
npm install
cp ../.env.example ../.env   # optional; sensible defaults are built in
npm run dev                  # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                  # http://localhost:5173 (proxies /api → :5000)
```

### Environment variables (root `.env`)
| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Backend port. On `EADDRINUSE` the server auto-increments (e.g. macOS AirPlay owns 5000) and logs the actual port. |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/news_aggregator` | Primary MongoDB. Unreachable → in-memory fallback. |
| `NEWS_API_KEY` | — | Enables the NewsAPI adapter. |
| `GNEWS_API_KEY` | — | Enables the GNews adapter. |
| `BACKEND_URL` | `http://localhost:5000` | Vite dev-proxy target if the backend landed on another port. |

> The curated corpus is **always** active, so the feed, pagination, summarization,
> and Q&A work with zero keys and zero network access.

### Verification
```bash
cd backend && npm test        # 14 tests: corpus, pagination, persistence, AI, feeds
cd frontend && npm run build  # production build
```

---

## 4. API Reference

Base URL: `http://localhost:5000/api`

### `GET /health`
```json
{ "status": "ok", "dbConnected": true, "dbMode": "memory", "totalArticles": 32, "uptimeSec": 12, "timestamp": "..." }
```

### `GET /articles`
Query: `category` (`All | For You | Tech | Finance | Global | Sports | Bookmarks | History`),
`page` (≥1), `limit` (1–50), `search`, `userId` (default `default-user`).

```json
{ "articles": [ { "id": "…", "title": "…", "excerpt": "…", "body": "…", "url": "…",
  "imageUrl": "…", "source": "…", "provider": "curated", "category": "Tech",
  "publishedAt": "…", "readingTimeMin": 2, "sentimentTag": "Analytical" } ],
  "page": 1, "hasMore": true, "total": 32 }
```
> `For You` results additionally include `recommendationReason`.

### `POST /articles/:id/summarize`
Simulates 400–600 ms of AI latency, then returns exactly 3 extractive bullets.
```json
{ "articleId": "…", "bullets": ["…", "…", "…"], "model": "quantiphi-vibe-summarizer-v1" }
```

### `POST /articles/:id/ask`
Body: `{ "question": "…" }` → grounded answer scored against the article body.
```json
{ "answer": "According to the article, …", "confidence": "High", "supportingQuote": "…" }
```

### `GET /user/state?userId=default-user`
```json
{ "userId": "default-user", "bookmarks": [], "history": [] }
```

### `POST /user/bookmarks`
Body: `{ "userId": "default-user", "article": { … } }` → toggles and returns
`{ "bookmarked": true, "bookmarks": [...] }`.

### `POST /user/history`
Body: `{ "userId": "default-user", "article": { … } }` → upserts (no duplicates),
returns `{ "history": [...] }`. History is capped at 50 items.

---

## 5. Feature Notes & Design Trade-offs

- **Resilient startup over strict DB dependency.** A 3-second selection timeout
  decides between real MongoDB and `mongodb-memory-server`. Reviewers never hit a
  startup crash; persistence semantics are identical for the demo. The trade-off is
  that in-memory data is lost on restart.
- **Curated corpus as a first-class adapter.** External APIs are rate-limited and
  key-gated. An always-available corpus of 32 full-length articles guarantees
  pagination and AI features are demonstrable offline. External articles are merged
  on top when keys exist, then deduplicated.
- **Extractive, not abstractive, summarization.** TF-IDF sentence scoring (with
  position, numeric, and entity bonuses) is deterministic, dependency-free, and
  grounded in the source text — no hallucination risk. Trade-off: summaries quote
  sentences rather than paraphrasing.
- **Grounded Q&A with honest confidence.** Sentence scoring against question tokens
  and intents (who/when/why/how/numbers) yields a cited supporting quote and a
  High/Medium confidence. If evidence is weak, the answer says so instead of
  inventing facts.
- **Server-side "For You".** Category weights (bookmarks ×3, history ×1) plus title
  keyword affinity produce transparent reason tags. Read articles are excluded,
  falling back to the full pool so the tab is never empty.
- **Server-side search/filter/pagination everywhere.** React only renders state and
  forwards interactions; the backend is the single source of truth.
- **Port fallback.** macOS AirPlay Receiver occupies port 5000 on many machines;
  the server increments to the next free port instead of crashing, and the Vite
  proxy target is configurable via `BACKEND_URL`.
- **State ownership.** Bookmark/history UI always re-syncs from the server response,
  so multiple views (card, modal, counters, feeds) stay consistent.

---

## 6. Testing

`backend/tests/` uses the built-in `node --test` runner:

- **aggregation.test.js** — 32+ normalized articles, id/SHA-256 validity, excerpt
  bounds, category filter, search, page slicing/`hasMore`, live HTTP endpoint.
- **api.test.js** — Mongo persistence (bookmark toggle/dedupe, history upsert),
  exactly-3-bullet summarization with latency, Q&A grounding and validation,
  Bookmarks/History feeds, and `For You` affinity ranking.

```bash
cd backend && npm test
```

---

## 7. Tech Stack

**Backend:** Node.js, Express, Mongoose, mongodb-memory-server, Axios, dotenv, cors.
**Frontend:** React 18, Vite, Tailwind CSS v4, lucide-react.
**Testing:** Node.js built-in test runner.
