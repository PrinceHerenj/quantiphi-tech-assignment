import { useEffect, useRef } from 'react';
import { X, Bookmark, History, Clock, Check } from 'lucide-react';
import AskArticleBox from './AskArticleBox.jsx';
import { relativeTime, toneClasses, FALLBACK_IMAGE } from '../utils/format.js';

export default function ReadingModal({
  article,
  onClose,
  isBookmarked,
  isInHistory,
  onToggleBookmark,
  onAddHistory,
}) {
  const closeRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const paragraphs = String(article.body || '').split(/\n\n+/).filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-0 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reading-modal-title"
        className="relative w-full max-w-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-3 backdrop-blur sm:rounded-t-3xl">
          <span className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">Reading Mode</span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close reading mode"
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <img
          src={article.imageUrl}
          alt=""
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="h-64 w-full object-cover"
        />

        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="rounded-full bg-slate-900 px-2.5 py-1 font-semibold uppercase tracking-wide text-white">
              {article.category}
            </span>
            <span className="font-semibold text-slate-700">{article.source}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt}>{relativeTime(article.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" /> {article.readingTimeMin} min read
            </span>
            <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${toneClasses(article.sentimentTag)}`}>
              {article.sentimentTag}
            </span>
          </div>

          <h2 id="reading-modal-title" className="font-serif text-3xl font-semibold leading-tight text-slate-900">
            {article.title}
          </h2>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onAddHistory(article)}
              disabled={isInHistory}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                isInHistory
                  ? 'cursor-default bg-emerald-50 text-emerald-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isInHistory ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" /> In History
                </>
              ) : (
                <>
                  <History className="h-4 w-4" aria-hidden="true" /> Add to History
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onToggleBookmark(article)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                isBookmarked
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                  : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              aria-pressed={isBookmarked}
            >
              <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            <a
              href={article.url}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center rounded-full px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
            >
              Read at source ↗
            </a>
          </div>

          <div className="space-y-4 text-[15px] leading-7 text-slate-700">
            {paragraphs.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          <AskArticleBox article={article} />
        </div>
      </div>
    </div>
  );
}
