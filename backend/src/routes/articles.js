import { Router } from 'express';
import { getAggregationService } from '../services/aggregationService.js';
import { summarizeArticle } from '../services/summarizerService.js';
import { answerQuestion } from '../services/articleQAService.js';
import { personalize } from '../services/personalizerService.js';
import { getUserState } from '../services/userStateService.js';

const router = Router();

function paginate(items, { page, limit }) {
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 8));
  const start = (pageNum - 1) * limitNum;
  const articles = items.slice(start, start + limitNum);
  return {
    articles,
    page: pageNum,
    hasMore: start + articles.length < items.length,
    total: items.length,
  };
}

function applySearch(items, search) {
  const term = String(search || '').trim().toLowerCase();
  if (!term) return items;
  return items.filter((a) =>
    [a.title, a.excerpt, a.body, a.source, a.category].join(' ').toLowerCase().includes(term)
  );
}

// GET /api/articles?category=All&page=1&limit=8&search=&userId=default-user
router.get('/', async (req, res, next) => {
  try {
    const { category = 'All', page = 1, limit = 8, search = '', userId } = req.query;
    const categoryName = String(category);
    const service = getAggregationService();

    // All / explicit categories → aggregation service handles filtering+search.
    if (!['For You', 'Bookmarks', 'History'].includes(categoryName)) {
      const result = await service.query({ category: categoryName, page, limit, search });
      return res.json(result);
    }

    const state = await getUserState(userId);
    let items;

    if (categoryName === 'Bookmarks') {
      items = state.bookmarks
        .map((b) => b.articleSnapshot)
        .filter(Boolean)
        .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    } else if (categoryName === 'History') {
      items = state.history.map((h) => h.articleSnapshot).filter(Boolean);
    } else {
      const all = await service.getAll();
      items = personalize(all, state);
    }

    return res.json(paginate(applySearch(items, search), { page, limit }));
  } catch (err) {
    next(err);
  }
});

// POST /api/articles/:id/summarize
router.post('/:id/summarize', async (req, res, next) => {
  try {
    const article = await getAggregationService().getById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Article not found' });
    const result = await summarizeArticle(article);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/articles/:id/ask  { question }
router.post('/:id/ask', async (req, res, next) => {
  try {
    const question = String(req.body?.question || '').trim();
    if (!question) return res.status(400).json({ error: 'A non-empty question is required' });

    const article = await getAggregationService().getById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Article not found' });

    await new Promise((resolve) => setTimeout(resolve, 250 + Math.floor(Math.random() * 200)));
    res.json(answerQuestion(article, question));
  } catch (err) {
    next(err);
  }
});

export default router;
