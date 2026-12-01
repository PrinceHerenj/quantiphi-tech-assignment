const STOPWORDS = new Set(
  'a an the and or but if while of to in on at by for with from as is are was were be been being this that these those it its into over under after before between during about against more most less least than then so such not no nor can could will would should may might must have has had do does did their his her they them we our you your i he she who whom which what when where why how new said says also just very much many one two three'.split(
    ' '
  )
);

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function splitSentences(text) {
  return String(text)
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 6);
}

function trimToWords(sentence, maxWords = 32) {
  const words = sentence.split(/\s+/);
  if (words.length <= maxWords) return sentence;
  return `${words.slice(0, maxWords).join(' ').replace(/[.,;:!?-]+$/, '')}...`;
}

/**
 * Extractive 3-bullet summarizer: scores sentences by TF-IDF keyword density,
 * position, numeric richness, and named-entity (capitalized token) presence.
 */
export function summarizeBody(article) {
  const sentences = splitSentences(article.body || '');
  if (sentences.length === 0) {
    return [article.title, article.excerpt || article.title, `Source: ${article.source || 'Wire Desk'}`];
  }

  const docs = sentences.map((s) => new Set(tokenize(s)));
  const df = new Map();
  for (const doc of docs) {
    for (const term of doc) df.set(term, (df.get(term) || 0) + 1);
  }
  const n = sentences.length;

  const scored = sentences.map((sentence, index) => {
    const terms = tokenize(sentence);
    let score = 0;
    for (const term of terms) {
      const tf = terms.filter((t) => t === term).length / terms.length;
      const idf = Math.log(n / (df.get(term) || 1) + 1);
      score += tf * idf;
    }
    score /= Math.sqrt(terms.length || 1);
    if (index < 2) score += 0.18; // lead-sentence bonus
    if (/\d/.test(sentence)) score += 0.08; // numbers / dates / figures
    const entities = sentence
      .split(/\s+/)
      .slice(1)
      .filter((w) => /^[A-Z][a-z]+/.test(w)).length;
    score += Math.min(entities, 3) * 0.03;
    return { sentence, index, score };
  });

  const picked = [];
  const used = new Set();
  for (const candidate of [...scored].sort((a, b) => b.score - a.score)) {
    const key = candidate.sentence.toLowerCase();
    if (used.has(key)) continue;
    used.add(key);
    picked.push(candidate);
    if (picked.length === 3) break;
  }
  picked.sort((a, b) => a.index - b.index);

  const bullets = picked.map((p) => trimToWords(p.sentence));

  // Guarantee exactly 3 bullets even for very short bodies.
  const fallbacks = [
    article.title,
    article.excerpt,
    `${article.source || 'The wire'} reports on ${article.category || 'this story'}.`,
  ].filter(Boolean);
  for (const fallback of fallbacks) {
    if (bullets.length >= 3) break;
    const text = trimToWords(String(fallback));
    if (!bullets.some((b) => b.toLowerCase() === text.toLowerCase())) bullets.push(text);
  }

  return bullets.slice(0, 3);
}

export async function summarizeArticle(article) {
  const latency = 400 + Math.floor(Math.random() * 200);
  await new Promise((resolve) => setTimeout(resolve, latency));
  return {
    articleId: article.id,
    bullets: summarizeBody(article),
    model: 'quantiphi-vibe-summarizer-v1',
  };
}
