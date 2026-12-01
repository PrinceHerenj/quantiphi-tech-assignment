import axios from 'axios';
import { composeBody } from './textUtils.js';

const CATEGORY_MAP = {
  technology: 'Tech',
  business: 'Finance',
  general: 'Global',
  sports: 'Sports',
};

/**
 * GNews.io adapter. Active only when GNEWS_API_KEY is configured.
 */
export class GNewsAdapter {
  constructor() {
    this.key = process.env.GNEWS_API_KEY || '';
    this.provider = 'gnews';
  }

  isEnabled() {
    return Boolean(this.key);
  }

  async fetchArticles() {
    if (!this.isEnabled()) return [];

    const categories = Object.keys(CATEGORY_MAP);
    const results = await Promise.allSettled(
      categories.map(async (category) => {
        const { data } = await axios.get('https://gnews.io/api/v4/top-headlines', {
          params: {
            category,
            lang: 'en',
            max: 8,
            apikey: this.key,
          },
          timeout: 6000,
        });
        return (data.articles || [])
          .filter((a) => a.title)
          .map((a) => ({
            title: a.title,
            body: composeBody(a.content, a.description),
            excerpt: a.description || '',
            url: a.url || '',
            imageUrl: a.image || '',
            source: a.source?.name || 'GNews',
            category: CATEGORY_MAP[category],
            publishedAt: a.publishedAt || new Date().toISOString(),
          }))
          .filter((a) => a.body.length >= 80);
      })
    );

    return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  }
}
