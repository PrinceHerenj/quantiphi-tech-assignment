import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Newspaper, AlertCircle } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import CategoryBar from './components/CategoryBar.jsx';
import ArticleCard from './components/ArticleCard.jsx';
import ReadingModal from './components/ReadingModal.jsx';
import { fetchArticles, getUserState, toggleBookmark, addHistory } from './api/client.js';

const PAGE_SIZE = 8;
const USER_ID = 'default-user';

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="aspect-[16/9] animate-pulse bg-slate-200" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}

export default function App() {
  const [category, setCategory] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [articles, setArticles] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [userState, setUserState] = useState({ bookmarks: [], history: [] });
  const [selectedArticle, setSelectedArticle] = useState(null);

  const requestId = useRef(0);
  const sentinelRef = useRef(null);

  // Debounced server-side search
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadPage = useCallback(
    async (targetPage, { append = false } = {}) => {
      const id = ++requestId.current;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');
      try {
        const data = await fetchArticles({
          category,
          page: targetPage,
          limit: PAGE_SIZE,
          search,
          userId: USER_ID,
        });
        if (id !== requestId.current) return; // stale response
        setArticles((prev) => (append ? [...prev, ...data.articles] : data.articles));
        setPage(data.page);
        setHasMore(data.hasMore);
        setTotal(data.total);
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err.message || 'Could not load the feed.');
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [category, search]
  );

  // Reset feed when category or debounced search changes
  useEffect(() => {
    setArticles([]);
    setPage(1);
    setHasMore(false);
    loadPage(1);
  }, [loadPage]);

  const loadUserState = useCallback(async () => {
    try {
      const state = await getUserState(USER_ID);
      setUserState({ bookmarks: state.bookmarks || [], history: state.history || [] });
    } catch {
      // Counters are non-critical; feed remains usable.
    }
  }, []);

  useEffect(() => {
    loadUserState();
  }, [loadUserState]);

  const handleToggleBookmark = useCallback(
    async (article) => {
      try {
        const result = await toggleBookmark(article, USER_ID);
        setUserState((prev) => ({ ...prev, bookmarks: result.bookmarks }));
        if (category === 'Bookmarks' || category === 'For You') {
          loadPage(1);
        }
      } catch (err) {
        setError(err.message || 'Could not update bookmark.');
      }
    },
    [category, loadPage]
  );

  const handleAddHistory = useCallback(
    async (article) => {
      try {
        const result = await addHistory(article, USER_ID);
        setUserState((prev) => ({ ...prev, history: result.history }));
      } catch (err) {
        setError(err.message || 'Could not add to history.');
      }
    },
    []
  );

  const loadMore = useCallback(() => {
    if (!hasMore || loading || loadingMore) return;
    loadPage(page + 1, { append: true });
  }, [hasMore, loading, loadingMore, page, loadPage]);

  // Infinite scroll sentinel
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore]);

  const bookmarkedIds = new Set(userState.bookmarks.map((b) => b.articleId));
  const historyIds = new Set(userState.history.map((h) => h.articleId));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        search={searchInput}
        onSearchChange={setSearchInput}
        savedCount={userState.bookmarks.length}
        readCount={userState.history.length}
      />
      <CategoryBar active={category} onChange={setCategory} />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-5 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold text-slate-900">
            {category === 'All' ? 'Top Stories' : category}
          </h2>
          {!loading && <span className="text-sm text-slate-500">{total} articles</span>}
        </div>

        {error && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4" aria-hidden="true" /> {error}
            </span>
            <button
              type="button"
              onClick={() => loadPage(page)}
              className="rounded-full border border-rose-300 px-3 py-1 text-xs font-semibold hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
            <Newspaper className="h-10 w-10 text-slate-300" aria-hidden="true" />
            <p className="font-medium text-slate-700">No articles here yet</p>
            <p className="max-w-sm text-sm text-slate-500">
              {category === 'Bookmarks'
                ? 'Bookmark a story from the feed and it will appear here.'
                : category === 'History'
                  ? 'Open a story in reading mode and it will show up in your history.'
                  : search
                    ? `No results for “${search}”. Try a different search.`
                    : 'Try another category or clear your search.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  isBookmarked={bookmarkedIds.has(article.id)}
                  onToggleBookmark={handleToggleBookmark}
                  onOpen={setSelectedArticle}
                  showReason={category === 'For You'}
                />
              ))}
            </div>

            <div ref={sentinelRef} className="flex justify-center py-8">
              {loadingMore && (
                <span className="inline-flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading more stories…
                </span>
              )}
              {!hasMore && !loadingMore && articles.length > 0 && (
                <span className="text-sm text-slate-400">You’re all caught up.</span>
              )}
            </div>
          </>
        )}
      </main>

      {selectedArticle && (
        <ReadingModal
          article={selectedArticle}
          onClose={() => setSelectedArticle(null)}
          isBookmarked={bookmarkedIds.has(selectedArticle.id)}
          isInHistory={historyIds.has(selectedArticle.id)}
          onToggleBookmark={handleToggleBookmark}
          onAddHistory={handleAddHistory}
        />
      )}
    </div>
  );
}
