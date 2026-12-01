import UserState from '../models/UserState.js';

const DEFAULT_USER = 'default-user';
const HISTORY_LIMIT = 50;

function normalizeUserId(userId) {
  return String(userId || '').trim() || DEFAULT_USER;
}

function snapshotArticle(article) {
  if (!article || typeof article !== 'object' || !article.id || !article.title) {
    const err = new Error('A valid article object (with id and title) is required');
    err.status = 400;
    throw err;
  }
  return {
    id: article.id,
    title: article.title,
    excerpt: article.excerpt || '',
    body: article.body || '',
    url: article.url || '',
    imageUrl: article.imageUrl || '',
    source: article.source || '',
    provider: article.provider || '',
    category: article.category || '',
    publishedAt: article.publishedAt || '',
    readingTimeMin: article.readingTimeMin || 1,
    sentimentTag: article.sentimentTag || 'Neutral',
  };
}

async function getOrCreate(userId) {
  const key = normalizeUserId(userId);
  let doc = await UserState.findOne({ userId: key });
  if (!doc) {
    doc = await UserState.create({ userId: key, bookmarks: [], history: [] });
  }
  return doc;
}

export async function getUserState(userId) {
  const doc = await getOrCreate(userId);
  return {
    userId: doc.userId,
    bookmarks: doc.bookmarks,
    history: doc.history,
  };
}

export async function toggleBookmark(userId, article) {
  const snapshot = snapshotArticle(article);
  const doc = await getOrCreate(userId);
  const index = doc.bookmarks.findIndex((b) => b.articleId === snapshot.id);

  let bookmarked;
  if (index >= 0) {
    doc.bookmarks.splice(index, 1);
    bookmarked = false;
  } else {
    doc.bookmarks.unshift({ articleId: snapshot.id, articleSnapshot: snapshot, savedAt: new Date() });
    bookmarked = true;
  }
  await doc.save();
  return { bookmarked, bookmarks: doc.bookmarks };
}

export async function addHistory(userId, article) {
  const snapshot = snapshotArticle(article);
  const doc = await getOrCreate(userId);

  const filtered = doc.history.filter((h) => h.articleId !== snapshot.id);
  filtered.unshift({ articleId: snapshot.id, articleSnapshot: snapshot, viewedAt: new Date() });
  doc.history = filtered.slice(0, HISTORY_LIMIT);
  await doc.save();
  return { history: doc.history };
}
