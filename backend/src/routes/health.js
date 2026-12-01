import { Router } from 'express';
import { isDBConnected, getConnectionMode } from '../config/db.js';

const router = Router();

// GET /api/health
router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    dbConnected: isDBConnected(),
    dbMode: getConnectionMode(),
    totalArticles: 0,
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;
