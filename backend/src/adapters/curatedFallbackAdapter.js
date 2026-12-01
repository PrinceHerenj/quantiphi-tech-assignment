import { curatedArticles } from '../data/curatedArticles.js';

/**
 * Always-available adapter backed by the curated corpus. Guarantees the feed
 * is fully populated (and paginatable) with no API keys or network access.
 */
export class CuratedFallbackAdapter {
  constructor() {
    this.provider = 'curated';
  }

  isEnabled() {
    return true;
  }

  async fetchArticles() {
    return curatedArticles.map(({ ageHours, ...article }) => ({
      ...article,
      publishedAt: new Date(Date.now() - ageHours * 60 * 60 * 1000).toISOString(),
    }));
  }
}
