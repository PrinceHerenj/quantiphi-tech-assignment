const STOPWORDS = new Set(
  'a an the and or but if of to in on at by for with from as is are was were be been being this that these those it its into over under after before between during about against more most less least than then so such not no nor can could will would should may might must have has had do does did their his her they them we our you your i he she who whom which what when where why how new said says also just very much many one two three'.split(
    ' '
  )
);

function keywords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOPWORDS.has(w));
}

/**
 * Server-side "For You" semantic affinity engine. Builds category weights and
 * a keyword affinity vector from the user's MongoDB history and bookmarks,
 * then ranks unread articles with a human-readable recommendation reason.
 */
export function personalize(articles, state) {
  const bookmarks = state?.bookmarks || [];
  const history = state?.history || [];

  const categoryWeights = new Map();
  const keywordWeights = new Map();

  const learn = (snapshot, weight) => {
    if (!snapshot) return;
    const cat = snapshot.category;
    if (cat) categoryWeights.set(cat, (categoryWeights.get(cat) || 0) + weight);
    for (const word of keywords(`${snapshot.title || ''} ${snapshot.excerpt || ''}`)) {
      keywordWeights.set(word, (keywordWeights.get(word) || 0) + weight);
    }
  };

  for (const b of bookmarks) learn(b.articleSnapshot, 3);
  for (const h of history) learn(h.articleSnapshot, 1);

  const readIds = new Set([
    ...bookmarks.map((b) => b.articleId),
    ...history.map((h) => h.articleId),
  ]);

  const topKeywords = [...keywordWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word]) => word);

  const scoreArticle = (article) => {
    const catWeight = categoryWeights.get(article.category) || 0;
    const text = `${article.title} ${article.excerpt}`.toLowerCase();
    const matched = topKeywords.filter((k) => text.includes(k));
    const keywordScore = matched.reduce(
      (acc, k) => acc + (keywordWeights.get(k) || 0) * 0.25,
      0
    );
    return { score: catWeight + keywordScore, matched };
  };

  const unread = articles.filter((a) => !readIds.has(a.id));
  const pool = unread.length > 0 ? unread : articles;

  const ranked = pool
    .map((article) => {
      const { score, matched } = scoreArticle(article);
      let recommendationReason;
      if (matched.length >= 2) {
        recommendationReason = `Matches your interest in ${matched
          .slice(0, 2)
          .map((w) => w.replace(/-/g, ' '))
          .join(' & ')}`;
      } else if (categoryWeights.get(article.category)) {
        recommendationReason = `Recommended because you follow ${article.category}`;
      } else {
        recommendationReason = `Trending in ${article.category}`;
      }
      return { ...article, recommendationReason, _affinity: score };
    })
    .sort((a, b) => b._affinity - a._affinity || new Date(b.publishedAt) - new Date(a.publishedAt));

  return ranked.map(({ _affinity, ...article }) => article);
}
