import { Search, Bookmark, History, Sparkles } from 'lucide-react';

export default function Navbar({ search, onSearchChange, savedCount, readCount }) {
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-indigo-600" aria-hidden="true" />
          <div>
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-slate-900">
              The Quantiphi Wire
            </h1>
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
              Personalized. Summarized. On point.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search stories, topics, sources…"
              aria-label="Search articles"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div className="flex items-center gap-1 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1" title="Saved articles">
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> {savedCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1" title="Read articles">
              <History className="h-3.5 w-3.5" aria-hidden="true" /> {readCount}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
