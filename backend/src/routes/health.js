import { Router } from 'express';
import { isDBConnected, getConnectionMode } from '../config/db.js';
import { getAggregationService } from '../services/aggregationService.js';

const router = Router();

// GET /api/health
router.get('/', async (req, res) => {
  let totalArticles = 0;
  try {
    totalArticles = await getAggregationService().getTotal();
  } catch {
    totalArticles = 0;
  }
  res.json({
    status: 'ok',
    dbConnected: isDBConnected(),
    dbMode: getConnectionMode(),
    totalArticles,
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;
