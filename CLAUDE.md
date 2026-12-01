# CLAUDE.md — Agent Execution Rules

## Role & Context
You are building a full-stack News Aggregator for a timed engineering evaluation. Every milestone must end in a clean, runnable state and an atomic Git commit.

## Hard Constraints
1. **Server-Side Logic Only:** Never filter, paginate, summarize, rank, or answer questions in React. All computation, validation, and state logic MUST live in `backend/src/services/`.
2. **Zero-Crash Startup:** MongoDB connection must connect to `process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/news_aggregator'` and automatically fall back to `mongodb-memory-server` on connection error so reviewers never hit startup failures.
3. **Resilient News Feed:** `AggregationService` must support `NEWS_API_KEY` and `GNEWS_API_KEY` when present, and seamlessly merge/fallback to `CuratedFallbackAdapter` (32+ full-length articles across Tech, Finance, Global, Sports) so pagination works even without external API keys.
4. **Strict Summarization UX:** Clicking "Summarize" on an article card calls `POST /api/articles/:id/summarize` and expands that card to display the 3-bullet summary in place of the card's text content.
5. **No Stubs or Placeholders:** Every button, tab, modal action, and API route must be 100% functional end-to-end.

## Commands
- Backend install & test: `cd backend && npm install && npm test`
- Backend dev: `cd backend && npm run dev` (Port 5000)
- Frontend install & build: `cd frontend && npm install && npm run build`
- Frontend dev: `cd frontend && npm run dev` (Port 5173, proxy `/api` to `http://localhost:5000`)

## Git Discipline
After completing and verifying each milestone in `TASKS.md`, stage and commit immediately using conventional commit messages (`chore:`, `feat:`, `test:`, `docs:`). Never leave broken code uncommitted.