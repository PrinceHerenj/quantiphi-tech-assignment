import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProviderText, composeBody } from '../src/adapters/textUtils.js';
import { NewsApiAdapter } from '../src/adapters/newsApiAdapter.js';
import { GNewsAdapter } from '../src/adapters/gNewsAdapter.js';

test('cleanProviderText strips truncation markers and normalizes newlines', () => {
  const raw = 'First line.\r\nSecond line… [+13428 chars]';
  const clean = cleanProviderText(raw);
  assert.equal(clean.includes('[+13428 chars]'), false);
  assert.equal(clean.includes('\r'), false);
  assert.equal(clean, 'First line.\nSecond line');
});

test('composeBody appends distinct descriptions without duplicating them', () => {
  const same = composeBody('The full article body text continues here.', 'The full article body text continues here.');
  assert.equal(same, 'The full article body text continues here.');

  const distinct = composeBody(
    'Second paragraph with additional reporting detail.',
    'A distinct summary of the story.'
  );
  assert.ok(distinct.startsWith('A distinct summary of the story.'));
  assert.ok(distinct.includes('Second paragraph with additional reporting detail.'));
});

test('adapters are inert without API keys', async () => {
  const news = new NewsApiAdapter();
  news.key = '';
  const gnews = new GNewsAdapter();
  gnews.key = '';
  assert.equal(news.isEnabled(), false);
  assert.equal(gnews.isEnabled(), false);
  assert.deepEqual(await news.fetchArticles(), []);
  assert.deepEqual(await gnews.fetchArticles(), []);
});
