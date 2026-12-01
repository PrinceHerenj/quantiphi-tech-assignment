import crypto from 'node:crypto';

export const CATEGORIES = ['Tech', 'Finance', 'Global', 'Sports'];

const SENTIMENT_KEYWORDS = {
  Urgent: ['crisis', 'crash', 'plunge', 'warns', 'warning', 'threat', 'emergency', 'disrupt', 'attack', 'stress', 'risk', 'tensions', 'probe', 'cuts', 'slides', 'constraints'],
  Bullish: ['rally', 'gain', 'growth', 'record high', 'record', 'beat', 'strong', 'rebound', 'optimism', 'surge', 'breakthrough', 'strengthen', 'rebound', 'expansion', 'boom'],
  Analytical: ['report', 'analysis', 'study', 'according', 'researchers', 'economists', 'survey', 'data', 'signal', 'forecast', 'shows', 'review', 'assessment', 'monitoring'],
};

export function makeId(raw) {
  return crypto
    .createHash('sha256')
    .update(String(raw.url || raw.title || '').trim().toLowerCase())
    .digest('hex');
}

export function buildExcerpt(body, title = '') {
  const firstParagraph = String(body).split(/\n\n+/)[0] || String(body);
  let text = firstParagraph.replace(/\s+/g, ' ').trim();
  if (text.length < 140 && title) text = `${title}. ${text}`;
  if (text.length <= 180) return text;
  const slice = text.slice(0, 175);
  const cut = slice.lastIndexOf(' ');
  return `${slice.slice(0, cut > 140 ? cut : 175).trim().replace(/[.,;:!?-]+$/, '')}...`;
}

export function calcReadingTime(body) {
  const words = String(body).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function inferSentiment(text) {
  const haystack = String(text).toLowerCase();
  const scores = Object.fromEntries(
    Object.entries(SENTIMENT_KEYWORDS).map(([tag, words]) => [
      tag,
      words.reduce((acc, w) => acc + (haystack.includes(w) ? 1 : 0), 0),
    ])
  );
  let best = 'Neutral';
  let bestScore = 0;
  for (const [tag, score] of Object.entries(scores)) {
    if (score > bestScore) {
      best = tag;
      bestScore = score;
    }
  }
  return best;
}

export function normalizeCategory(input) {
  const value = String(input || '').toLowerCase();
  const map = {
    tech: 'Tech',
    technology: 'Tech',
    finance: 'Finance',
    business: 'Finance',
    markets: 'Finance',
    global: 'Global',
    general: 'Global',
    world: 'Global',
    sports: 'Sports',
    sport: 'Sports',
  };
  return map[value] || 'Global';
}

/**
 * Normalize any provider payload into the unified Article contract.
 */
export function normalizeArticle(raw, provider) {
  const id = raw.id || makeId(raw);
  const body = String(raw.body || raw.content || raw.description || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const title = String(raw.title || '').trim();
  const category = CATEGORIES.includes(raw.category) ? raw.category : normalizeCategory(raw.category);

  return {
    id,
    title,
    excerpt: raw.excerpt || buildExcerpt(body, title),
    body,
    url: raw.url || '',
    imageUrl:
      raw.imageUrl ||
      `https://picsum.photos/seed/${id.slice(0, 16)}/800/500`,
    source: raw.source || 'Wire Desk',
    provider,
    category,
    publishedAt: raw.publishedAt || new Date().toISOString(),
    readingTimeMin: calcReadingTime(body),
    sentimentTag: inferSentiment(`${title} ${body}`),
  };
}

export function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
