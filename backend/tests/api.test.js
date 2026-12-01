import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

let server;
let baseUrl;
let techArticle;
let financeArticle;

before(async () => {
  await connectDB();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const res = await fetch(`${baseUrl}/api/articles?page=1&limit=50`);
  const body = await res.json();
  techArticle = body.articles.find((a) => a.category === 'Tech');
  financeArticle = body.articles.find((a) => a.category === 'Finance');
  assert.ok(techArticle && financeArticle, 'corpus must contain Tech and Finance articles');
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDB();
});

const post = (path, body) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('GET /api/user/state returns empty state for a new user', async () => {
  const res = await fetch(`${baseUrl}/api/user/state?userId=m3-empty-user`);
  assert.equal(res.status, 200);
  const state = await res.json();
  assert.equal(state.userId, 'm3-empty-user');
  assert.deepEqual(state.bookmarks, []);
  assert.deepEqual(state.history, []);
});

test('bookmark toggle persists, dedupes, and toggles off', async () => {
  const on = await post('/api/user/bookmarks', { userId: 'm3-bookmark-user', article: techArticle });
  assert.equal(on.status, 200);
  const onBody = await on.json();
  assert.equal(onBody.bookmarked, true);
  assert.equal(onBody.bookmarks.length, 1);
  assert.equal(onBody.bookmarks[0].articleId, techArticle.id);

  const stateRes = await fetch(`${baseUrl}/api/user/state?userId=m3-bookmark-user`);
  const state = await stateRes.json();
  assert.equal(state.bookmarks.length, 1);

  const off = await post('/api/user/bookmarks', { userId: 'm3-bookmark-user', article: techArticle });
  const offBody = await off.json();
  assert.equal(offBody.bookmarked, false);
  assert.equal(offBody.bookmarks.length, 0);
});

test('history upserts without duplicating the same article', async () => {
  const u = 'm3-history-user';
  await post('/api/user/history', { userId: u, article: techArticle });
  const second = await post('/api/user/history', { userId: u, article: financeArticle });
  const body = await second.json();
  assert.equal(body.history.length, 2);
  assert.equal(body.history[0].articleId, financeArticle.id, 'most recent first');

  await post('/api/user/history', { userId: u, article: techArticle });
  const stateRes = await fetch(`${baseUrl}/api/user/state?userId=${u}`);
  const state = await stateRes.json();
  assert.equal(state.history.length, 2, 're-viewing does not duplicate');
  assert.equal(state.history[0].articleId, techArticle.id);
});

test('POST /api/articles/:id/summarize returns exactly 3 bullets with AI latency', async () => {
  const started = Date.now();
  const res = await post(`/api/articles/${techArticle.id}/summarize`, {});
  const elapsed = Date.now() - started;
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.articleId, techArticle.id);
  assert.equal(body.model, 'quantiphi-vibe-summarizer-v1');
  assert.equal(body.bullets.length, 3);
  assert.ok(body.bullets.every((b) => typeof b === 'string' && b.length > 20));
  assert.ok(elapsed >= 400, `expected simulated latency, got ${elapsed}ms`);
});

test('summarize returns 404 for an unknown article id', async () => {
  const res = await post('/api/articles/does-not-exist/summarize', {});
  assert.equal(res.status, 404);
});

test('POST /api/articles/:id/ask answers from article context', async () => {
  const res = await post(`/api/articles/${techArticle.id}/ask`, {
    question: 'What is this article about and who is involved?',
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.answer.includes('article'));
  assert.ok(['High', 'Medium'].includes(body.confidence));
  assert.ok(body.supportingQuote.length > 20);
});

test('ask validates the question body', async () => {
  const res = await post(`/api/articles/${techArticle.id}/ask`, { question: '   ' });
  assert.equal(res.status, 400);
});

test('Bookmarks and History feeds return saved snapshots', async () => {
  const u = 'm3-feed-user';
  await post('/api/user/bookmarks', { userId: u, article: techArticle });
  await post('/api/user/history', { userId: u, article: financeArticle });

  const bookmarks = await (await fetch(`${baseUrl}/api/articles?category=Bookmarks&userId=${u}`)).json();
  assert.equal(bookmarks.total, 1);
  assert.equal(bookmarks.articles[0].id, techArticle.id);

  const history = await (await fetch(`${baseUrl}/api/articles?category=History&userId=${u}`)).json();
  assert.equal(history.total, 1);
  assert.equal(history.articles[0].id, financeArticle.id);
});

test('For You ranks articles by learned category affinity with reasons', async () => {
  const u = 'm3-foryou-user';
  await post('/api/user/history', { userId: u, article: techArticle });

  const res = await fetch(`${baseUrl}/api/articles?category=For%20You&userId=${u}&limit=10`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.total >= 31, 'read article is excluded from recommendations');
  assert.ok(!body.articles.some((a) => a.id === techArticle.id));
  assert.equal(body.articles[0].category, 'Tech', 'learned category ranked first');
  assert.ok(body.articles.every((a) => typeof a.recommendationReason === 'string'));
});
