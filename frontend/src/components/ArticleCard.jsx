import { useState } from 'react';
import { Bookmark, Sparkles, Loader2, Clock, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { summarizeArticle } from '../api/client.js';
import { relativeTime, toneClasses, FALLBACK_IMAGE } from '../utils/format.js';

export default function ArticleCard({ article, isBookmarked, onToggleBookmark, onOpen, showReason }) {
  const [summary, setSummary] = useState(null);
  const [showSummary, setShowSummary] = useState(true);
  const [summarizing, setSummarizing] = useState(false);
  const [error, setError] = useState('');

  const handleSummarize = async () => {
    setSummarizing(true);
    setError('');
    try {
      const result = await summarizeArticle(article.id);
      setSummary(result.bullets);
      setShowSummary(true);
    } catch (err) {
      setError(err.message || 'Could not summarize this article.');
    } finally {
      setSummarizing(false);
    }
  };

  const TitleTag = onOpen ? 'button' : 'h2';

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        {onOpen ? (
          <button type="button" onClick={() => onOpen(article)} className="block h-full w-full" aria-label={`Open ${article.title}`}>
            <img
              src={article.imageUrl}
              alt=""
              loading="lazy"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          </button>
        ) : (
          <img
            src={article.imageUrl}
            alt=""
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="h-full w-full object-cover"
          />
        )}

        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700 shadow-sm">
          {article.category}
        </span>

        <button
          type="button"
          onClick={() => onToggleBookmark(article)}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
          aria-pressed={isBookmarked}
          className={`absolute right-3 top-3 rounded-full p-2 shadow-sm transition ${
            isBookmarked ? 'bg-indigo-600 text-white' : 'bg-white/95 text-slate-600 hover:text-indigo-600'
          }`}
        >
          <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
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

        {showReason && article.recommendationReason && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {article.recommendationReason}
          </p>
        )}

        <TitleTag
          {...(onOpen
            ? { type: 'button', onClick: () => onOpen(article), className: 'text-left' }
            : { className: '' })}
        >
          <span className="font-serif text-lg font-semibold leading-snug text-slate-900 transition group-hover:text-indigo-700">
            {article.title}
          </span>
        </TitleTag>

        <div className="flex-1">
          {summarizing ? (
            <div className="space-y-2" aria-live="polite" aria-label="Generating summary">
              <div className="h-3 w-full animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-11/12 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-slate-200" />
            </div>
          ) : summary && showSummary ? (
            <div aria-live="polite">
              <p className="mb-2 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> AI Summary
              </p>
              <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700">
                {summary.map((bullet, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" aria-hidden="true" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
          )}
        </div>

        {error && <p className="text-xs text-rose-600">{error}</p>}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          {!summary ? (
            <button
              type="button"
              onClick={handleSummarize}
              disabled={summarizing}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {summarizing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {summarizing ? 'Summarizing…' : 'Summarize'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSummary((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
            >
              {showSummary ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> Show Original Preview
                </>
              ) : (
                <>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> Show Summary
                </>
              )}
            </button>
          )}

          {summary && (
            <button
              type="button"
              onClick={handleSummarize}
              disabled={summarizing}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-indigo-600 disabled:opacity-60"
              title="Regenerate summary"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Retry
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
