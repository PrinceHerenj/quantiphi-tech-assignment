const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export function fetchArticles({ category = 'All', page = 1, limit = 8, search = '', userId = 'default-user' } = {}) {
  const params = new URLSearchParams({
    category,
    page: String(page),
    limit: String(limit),
    search,
    userId,
  });
  return request(`/articles?${params.toString()}`);
}

export function summarizeArticle(articleId) {
  return request(`/articles/${encodeURIComponent(articleId)}/summarize`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function askArticle(articleId, question) {
  return request(`/articles/${encodeURIComponent(articleId)}/ask`, {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}

export function getUserState(userId = 'default-user') {
  return request(`/user/state?userId=${encodeURIComponent(userId)}`);
}

export function toggleBookmark(article, userId = 'default-user') {
  return request('/user/bookmarks', {
    method: 'POST',
    body: JSON.stringify({ userId, article }),
  });
}

export function addHistory(article, userId = 'default-user') {
  return request('/user/history', {
    method: 'POST',
    body: JSON.stringify({ userId, article }),
  });
}

export function fetchHealth() {
  return request('/health');
}
