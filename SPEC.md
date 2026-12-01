# SPEC.md — Personalized News Aggregator Platform

## 1. Architecture & Engineering Principles
- **Strict Client-Server Separation:** All API aggregation, schema normalization, pagination, summarization, Q&A inference, personalization scoring, search filtering, and MongoDB persistence MUST run on the backend server. The React frontend is strictly a presentation and interaction layer.
- **Tech Stack:**
  - **Backend:** Node.js, Express, Mongoose (MongoDB), Axios/Fetch, dotenv, cors.
  - **Frontend:** React 18 (Vite), Tailwind CSS, Lucide Icons.
  - **Database:** MongoDB (`MONGODB_URI` via `.env`, defaulting to `mongodb://127.0.0.1:27017/news_aggregator`, with automatic fallback to `mongodb-memory-server` if local `mongod` is unavailable so the app never crashes on startup).
- **Project Structure:**
  ```text
  /
  ├── backend/
  │   ├── src/
  │   │   ├── adapters/        # NewsAPI, GNews, and RichFallback adapters
  │   │   ├── models/          # Mongoose schemas (UserState, CachedArticle)
  │   │   ├── services/        # Aggregator, Summarizer, ArticleQA, Personalizer
  │   │   ├── routes/          # Express REST endpoints
  │   │   ├── data/            # Curated multi-paragraph fallback dataset (32+ articles)
  │   │   └── server.js        # Entry point
  │   ├── tests/               # Backend integration & unit tests (node --test)
  │   └── package.json
  ├── frontend/
  │   ├── src/
  │   │   ├── components/      # Navbar, CategoryBar, ArticleCard, ReadingModal, AskArticleBox
  │   │   ├── api/             # Thin fetch wrapper calling backend endpoints
  │   │   └── App.jsx
  │   └── package.json
  ├── .env.example
  └── README.md
  ```

## 2. Unified Article Data Model
Every external source (NewsAPI, GNews API, or Fallback Provider) must be normalized on the server into this exact JSON contract:
```json
{
  "id": "string (deterministic SHA-256 hash of url/title)",
  "title": "string",
  "excerpt": "string (140-180 chars)",
  "body": "string (full multi-paragraph text, minimum 4-6 sentences for summarization/Q&A)",
  "url": "string",
  "imageUrl": "string (valid image URL with reliable placeholder fallback)",
  "source": "string (e.g., 'Reuters', 'TechCrunch', 'Bloomberg', 'ESPN')",
  "provider": "string ('newsapi' | 'gnews' | 'curated')",
  "category": "string ('Tech' | 'Finance' | 'Global' | 'Sports')",
  "publishedAt": "ISO-8601 timestamp string",
  "readingTimeMin": "number (computed server-side from word count)",
  "sentimentTag": "string ('Analytical' | 'Bullish' | 'Urgent' | 'Neutral' - computed server-side)"
}
```

## 3. Content Aggregation Pipeline (Adapter Pattern)
- Implement `AggregationService` combining results from:
  1. `NewsApiAdapter` (active when `NEWS_API_KEY` is set in `.env`)
  2. `GNewsAdapter` (active when `GNEWS_API_KEY` is set in `.env`)
  3. `CuratedFallbackAdapter` (always available; provides 32+ realistic, full-length articles across `Tech`, `Finance`, `Global`, and `Sports` so infinite scroll and AI features work reliably out-of-the-box without external rate limits).
- Deduplicate normalized articles by `id` / normalized title and cache them in memory/MongoDB.

## 4. MongoDB Persistence Schema
Collection `userstates` stores user-specific JSON objects keyed by `userId` (default: `"default-user"`):
```json
{
  "userId": "default-user",
  "bookmarks": [
    {
      "articleId": "string",
      "articleSnapshot": { "...Unified Article Object..." },
      "savedAt": "Date"
    }
  ],
  "history": [
    {
      "articleId": "string",
      "articleSnapshot": { "...Unified Article Object..." },
      "viewedAt": "Date"
    }
  ]
}
```

## 5. Backend REST API Contract
1. `GET /api/health` -> `{ status: "ok", dbConnected: boolean, totalArticles: number }`
2. `GET /api/articles?category=All&page=1&limit=8&search=&userId=default-user`
   - Supports categories: `All`, `For You`, `Tech`, `Finance`, `Global`, `Sports`, `Bookmarks`, `History`.
   - Performs server-side filtering, search matching, personalization ranking (for `For You`), and pagination.
   - Returns `{ articles: Article[], page, hasMore: boolean, total: number }`.
3. `POST /api/articles/:id/summarize`
   - Simulates an AI request (400–600ms realistic latency) and runs a server-side extractive/heuristic NLP summarizer (scoring sentences by TF-IDF keyword density, position, and named-entity/numeric richness) to generate **exactly 3 concise bullet points**.
   - Returns `{ articleId, bullets: [string, string, string], model: "quantiphi-vibe-summarizer-v1" }`.
4. `POST /api/articles/:id/ask` *(Extra Feature #1)*
   - Body: `{ "question": "string" }`
   - Server-side conversational Q&A engine grounded in the article's `body` and metadata. Scores sentences against tokenized question intent (who/what/when/numbers/impact) and formats a natural, grounded response with confidence score and cited snippet.
   - Returns `{ answer: string, confidence: "High" | "Medium", supportingQuote: string }`.
5. `GET /api/user/state?userId=default-user`
   - Returns `{ userId, bookmarks: [...], history: [...] }`.
6. `POST /api/user/bookmarks`
   - Body: `{ userId, article }` -> Toggles bookmark status in MongoDB and returns `{ bookmarked: boolean, bookmarks: [...] }`.
7. `POST /api/user/history`
   - Body: `{ userId, article }` -> Upserts article into user's MongoDB reading history and returns `{ history: [...] }`.

## 6. Frontend Requirements & UX
1. **Clean, Distraction-Free Editorial UI:**
   - Top header with app title, server-backed search bar (debounced), and quick counters for Saved (`Bookmarks`) and Read (`History`).
   - **Sticky Horizontal Category Bar:** `All`, `For You` (AI Personalized), `Tech`, `Finance`, `Global`, `Sports`, plus `Bookmarks` and `History` views.
2. **Infinite Scroll Feed:**
   - Uses `IntersectionObserver` sentinel at the bottom of the grid to automatically fetch `page + 1` from `GET /api/articles`.
   - Each card displays: Thumbnail (with graceful fallback), Category badge, Source tag, Relative Timestamp, Headline, short excerpt, Read-time & Tone badge, **"Summarize"** button, and quick Bookmark icon.
3. **The Vibe Check — Inline Card Summarization:**
   - Clicking **"Summarize"** on an article card triggers `POST /api/articles/:id/summarize` with a subtle loading skeleton.
   - On response, the card **expands inline to display the 3-bullet point summary instead of the article excerpt/content**, with a toggle button (`Show Original Preview` / `Show Summary`) so the user can switch cleanly.
4. **Reading Mode Modal:**
   - Clicking a card opens a distraction-free modal displaying the full headline, metadata, hero image, full article body, **"Add to History"** button (with visual "In History" state), and **"Bookmark"** toggle button.
   - Includes **Extra Feature #1 ("Ask This Article" AI Assistant)** panel directly inside the modal where users can click suggested prompts or type custom questions about the article.
5. **Extra Feature #2 (Server-Side "For You" Semantic Affinity Engine):**
   - Selecting the **`For You`** tab calls the backend personalization engine, which computes category weights and keyword affinity vectors from the user's MongoDB `history` and `bookmarks` to rank unread articles with a `"Recommended for you"` reason tag (e.g., `"Matches your interest in AI & Markets"`).