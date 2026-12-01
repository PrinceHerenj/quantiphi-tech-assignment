import { Router } from 'express';
import { getAggregationService } from '../services/aggregationService.js';

const router = Router();

// GET /api/articles?category=All&page=1&limit=8&search=&userId=default-user
router.get('/', async (req, res, next) => {
  try {
    const { category = 'All', page = 1, limit = 8, search = '' } = req.query;
    const result = await getAggregationService().query({
      category,
      page,
      limit,
      search,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
