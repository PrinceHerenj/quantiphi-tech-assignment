import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { AggregationService } from '../src/services/aggregationService.js';
import { CuratedFallbackAdapter } from '../src/adapters/curatedFallbackAdapter.js';

function makeService() {
  return new AggregationService([new CuratedFallbackAdapter()]);
}

test('fallback corpus exposes at least 32 normalized articles', async () => {
  const service = makeService();
  const articles = await service.getAll();
  assert.ok(articles.length >= 32, `expected >=32, got ${articles.length}`);
  for (const a of articles) {
    assert.ok(a.id && a.id.length === 64, 'id is sha-256 hex');
    assert.ok(['Tech', 'Finance', 'Global', 'Sports'].includes(a.category));
    assert.ok(a.readingTimeMin >= 1);
    assert.ok(['Analytical', 'Bullish', 'Urgent', 'Neutral'].includes(a.sentimentTag));
    assert.ok(a.excerpt.length >= 140 && a.excerpt.length <= 183, `excerpt length ${a.excerpt.length}`);
    assert.ok(a.imageUrl.startsWith('https://'));
  }
});

test('pagination slices pages and reports hasMore correctly', async () => {
  const service = makeService();
  const first = await service.query({ page: 1, limit: 8 });
  assert.equal(first.articles.length, 8);
  assert.equal(first.total, 32);
  assert.equal(first.page, 1);
  assert.equal(first.hasMore, true);

  const last = await service.query({ page: 4, limit: 8 });
  assert.equal(last.articles.length, 8);
  assert.equal(last.hasMore, false);

  const ids = new Set([...first.articles, ...last.articles].map((a) => a.id));
  assert.equal(ids.size, 16, 'pages do not overlap');
});

test('category filter returns only that category', async () => {
  const service = makeService();
  for (const category of ['Tech', 'Finance', 'Global', 'Sports']) {
    const result = await service.query({ category, page: 1, limit: 50 });
    assert.equal(result.total, 8);
    assert.ok(result.articles.every((a) => a.category === category));
  }
});

test('search matches title/body case-insensitively', async () => {
  const service = makeService();
  const result = await service.query({ search: 'quantum', limit: 50 });
  assert.ok(result.total >= 1);
  assert.ok(result.articles.every((a) => `${a.title} ${a.body}`.toLowerCase().includes('quantum')));
});

test('GET /api/articles returns paginated JSON from the live app', async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const port = server.address().port;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/articles?category=Finance&page=1&limit=4`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.articles.length, 4);
    assert.equal(body.total, 8);
    assert.equal(body.hasMore, true);
    assert.ok(body.articles.every((a) => a.category === 'Finance'));
  } finally {
    server.close();
  }
});
