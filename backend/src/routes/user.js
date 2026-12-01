import { Router } from 'express';
import { getUserState, toggleBookmark, addHistory } from '../services/userStateService.js';

const router = Router();

// GET /api/user/state?userId=default-user
router.get('/state', async (req, res, next) => {
  try {
    const state = await getUserState(req.query.userId);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// POST /api/user/bookmarks  { userId, article }
router.post('/bookmarks', async (req, res, next) => {
  try {
    const { userId, article } = req.body || {};
    const result = await toggleBookmark(userId, article);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/user/history  { userId, article }
router.post('/history', async (req, res, next) => {
  try {
    const { userId, article } = req.body || {};
    const result = await addHistory(userId, article);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
