# TASKS.md — Time-Boxed Execution Plan (Cutoff: 10:15 PM)

- [ ] **Milestone 1 (Target: 9:15 PM) — Monorepo Scaffold & Backend Foundation**
  - Initialize `backend/` (Express, Mongoose, `mongodb-memory-server`, dotenv, cors, axios) and `frontend/` (Vite + React + Tailwind CSS + lucide-react) + `.env.example` + root `.gitignore`.
  - Implement MongoDB connection helper with automatic `mongodb-memory-server` fallback and `GET /api/health`.
  - Verify `GET /api/health` returns `200 OK`.
  - Commit: `git add . && git commit -m "chore: scaffold backend and frontend with resilient mongodb connection"`

- [ ] **Milestone 2 (Target: 9:30 PM) — Multi-Source Aggregation Pipeline & Fallback Corpus**
  - Implement `NewsApiAdapter`, `GNewsAdapter`, and `CuratedFallbackAdapter` (32 rich, multi-paragraph articles across `Tech`, `Finance`, `Global`, `Sports` with valid image URLs, sources, timestamps, server-computed `readingTimeMin` and `sentimentTag`).
  - Implement `AggregationService` schema normalization, deduplication, and `GET /api/articles` with server-side category filtering, search query matching, and pagination (`page`, `limit`, `hasMore`).
  - Verify pagination and category filtering via automated test (`node --test`).
  - Commit: `git add . && git commit -m "feat(backend): add multi-source news aggregation pipeline and paginated feed api"`

- [ ] **Milestone 3 (Target: 9:45 PM) — MongoDB Persistence & AI Services (Summarizer, Q&A, Personalizer)**
  - Implement Mongoose `UserState` model and `GET /api/user/state`, `POST /api/user/bookmarks`, `POST /api/user/history`.
  - Implement `SummarizerService` (`POST /api/articles/:id/summarize` -> simulated AI latency + extractive TF-IDF/entity 3-bullet condensation).
  - Implement `ArticleQAService` (`POST /api/articles/:id/ask` -> grounded conversational Q&A over article body) and `PersonalizerService` (`For You` affinity ranking from MongoDB history/bookmarks).
  - Write and run backend API integration tests covering persistence, 3-bullet summarization, Q&A, and personalization.
  - Commit: `git add . && git commit -m "feat(backend): implement mongodb persistence, 3-bullet summarizer, article qa, and personalization"`

- [ ] **Milestone 4 (Target: 10:00 PM) — Core Frontend Feed, Sticky Tabs & Inline Card Summarization**
  - Configure Vite proxy (`/api` -> `localhost:5000`) and build clean editorial UI shell.
  - Implement sticky horizontal category bar (`All`, `For You`, `Tech`, `Finance`, `Global`, `Sports`, `Bookmarks`, `History`) and server-debounced search bar.
  - Implement `IntersectionObserver` infinite scroll feed with `ArticleCard` (thumbnail, headline, source tag, timestamp, read-time/tone badge, bookmark toggle).
  - Implement inline **"Summarize"** button on `ArticleCard` that calls `POST /api/articles/:id/summarize` and expands the card to show the 3-bullet summary instead of the preview content.
  - Commit: `git add . && git commit -m "feat(frontend): build infinite scroll feed, sticky category tabs, and inline card summarization"`

- [ ] **Milestone 5 (Target: 10:10 PM) — Reading Mode Modal, "Ask This Article" Chat & Viva-Ready README**
  - Implement `ReadingModal` displaying full article body, explicit **"Add to History"** and **"Bookmark"** buttons synced to MongoDB, and the embedded **"Ask This Article"** interactive Q&A chat drawer.
  - Run `npm run build` in `frontend/` and `npm test` in `backend/` to verify zero build or test errors.
  - Write comprehensive `README.md` with Mermaid architecture diagram, API documentation, setup instructions, and design trade-offs for Viva review.
  - Commit & push: `git add . && git commit -m "feat: add reading mode modal, ask-the-article assistant, and architecture docs" && git push origin main`