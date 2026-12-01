import axios from 'axios';
import { composeBody } from './textUtils.js';

const CATEGORY_MAP = {
  technology: 'Tech',
  business: 'Finance',
  general: 'Global',
  sports: 'Sports',
};

/**
 * NewsAPI.org adapter. Active only when NEWS_API_KEY is configured;
 * failures degrade silently so the aggregator keeps serving the corpus.
 */
export class NewsApiAdapter {
  constructor() {
    this.key = process.env.NEWS_API_KEY || '';
    this.provider = 'newsapi';
  }

  isEnabled() {
    return Boolean(this.key);
  }

  async fetchArticles() {
    if (!this.isEnabled()) return [];

    const categories = Object.keys(CATEGORY_MAP);
    const results = await Promise.allSettled(
      categories.map(async (category) => {
        const { data } = await axios.get('https://newsapi.org/v2/top-headlines', {
          params: { category, language: 'en', pageSize: 8, apiKey: this.key },
          timeout: 6000,
        });
        return (data.articles || [])
          .filter((a) => a.title && a.title !== '[Removed]')
          .map((a) => ({
            title: a.title,
            body: composeBody(a.content, a.description),
            excerpt: a.description || '',
            url: a.url || '',
            imageUrl: a.urlToImage || '',
            source: a.source?.name || 'NewsAPI',
            category: CATEGORY_MAP[category],
            publishedAt: a.publishedAt || new Date().toISOString(),
          }))
          .filter((a) => a.body.length >= 80);
      })
    );

    return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  }
}
