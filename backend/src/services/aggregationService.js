import { CuratedFallbackAdapter } from '../adapters/curatedFallbackAdapter.js';
import { NewsApiAdapter } from '../adapters/newsApiAdapter.js';
import { GNewsAdapter } from '../adapters/gNewsAdapter.js';
import { normalizeArticle, normalizeTitle } from './normalizer.js';

const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Combines every enabled provider, normalizes to the unified Article contract,
 * deduplicates by id / normalized title, and serves server-side filtering,
 * search, and pagination.
 */
export class AggregationService {
  constructor(adapters) {
    this.adapters = adapters;
    this.articles = [];
    this.lastRefreshed = 0;
    this._refreshPromise = null;
  }

  async refresh() {
    const settled = await Promise.allSettled(
      this.adapters.map(async (adapter) => {
        if (!adapter.isEnabled()) return [];
        try {
          const raw = await adapter.fetchArticles();
          return raw.map((item) => normalizeArticle(item, adapter.provider));
        } catch (err) {
          console.warn(`[aggregation] adapter ${adapter.provider} failed: ${err.message}`);
          return [];
        }
      })
    );

    const seenIds = new Set();
    const seenTitles = new Set();
    const merged = [];

    for (const result of settled) {
      if (result.status !== 'fulfilled') continue;
      for (const article of result.value) {
        const titleKey = normalizeTitle(article.title);
        if (!article.title || seenIds.has(article.id) || seenTitles.has(titleKey)) continue;
        seenIds.add(article.id);
        seenTitles.add(titleKey);
        merged.push(article);
      }
    }

    merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    this.articles = merged;
    this.lastRefreshed = Date.now();
    return this.articles;
  }

  async ensureFresh() {
    const stale = Date.now() - this.lastRefreshed > CACHE_TTL_MS;
    if (this.articles.length > 0 && !stale) return this.articles;
    if (!this._refreshPromise) {
      this._refreshPromise = this.refresh().finally(() => {
        this._refreshPromise = null;
      });
    }
    return this._refreshPromise;
  }

  async getAll() {
    return this.ensureFresh();
  }

  async getTotal() {
    return (await this.ensureFresh()).length;
  }

  async getById(id) {
    const articles = await this.ensureFresh();
    return articles.find((a) => a.id === id) || null;
  }

  /**
   * Server-side category filter, search, and pagination.
   * `For You`, `Bookmarks`, `History` are resolved by higher-level services.
   */
  async query({ category = 'All', page = 1, limit = 8, search = '' } = {}) {
    const all = await this.ensureFresh();
    const wantedCategory = String(category || 'All');
    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 8));
    const term = String(search || '').trim().toLowerCase();

    let filtered = all;
    if (wantedCategory !== 'All' && wantedCategory !== 'For You') {
      filtered = filtered.filter((a) => a.category === wantedCategory);
    }
    if (term) {
      filtered = filtered.filter((a) =>
        [a.title, a.excerpt, a.body, a.source, a.category]
          .join(' ')
          .toLowerCase()
          .includes(term)
      );
    }

    const total = filtered.length;
    const start = (pageNum - 1) * limitNum;
    const articles = filtered.slice(start, start + limitNum);

    return {
      articles,
      page: pageNum,
      hasMore: start + articles.length < total,
      total,
    };
  }
}

let singleton = null;

export function getAggregationService() {
  if (!singleton) {
    singleton = new AggregationService([
      new NewsApiAdapter(),
      new GNewsAdapter(),
      new CuratedFallbackAdapter(),
    ]);
  }
  return singleton;
}

export function resetAggregationService() {
  singleton = null;
}
