const QUESTION_STOPWORDS = new Set(
  'a an the and or but if of to in on at by for with from as is are was were be been being this that these those it its into over under after before between during about against more most less least than then so such not no nor can could will would should may might must have has had do does did their his her they them we our you your i he she who whom which what when where why how does did is are was were tell me explain give describe summarize article story'.split(
    ' '
  )
);

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !QUESTION_STOPWORDS.has(w));
}

function splitSentences(text) {
  return String(text)
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 4);
}

function detectIntent(question) {
  const q = question.toLowerCase();
  return {
    when: /\b(when|year|date|month|time|deadline)\b/.test(q),
    who: /\b(who|whom|whose|which company|which team|which country)\b/.test(q),
    why: /\b(why|reason|cause|because|motivat)\b/.test(q),
    how: /\b(how|mechanism|process|work|way)\b/.test(q),
    numeric: /\b(how (much|many)|number|percent|price|cost|revenue|score)\b/.test(q) || /\d/.test(q),
  };
}

/**
 * Grounded extractive Q&A over the article body. Scores sentences against the
 * tokenized question and detected intent, then returns a confidence and quote.
 */
export function answerQuestion(article, question) {
  const qTokens = [...new Set(tokenize(question))];
  const intent = detectIntent(question);
  const sentences = splitSentences(`${article.title}. ${article.body || ''}`);

  if (sentences.length === 0) {
    return {
      answer: 'This article does not contain enough text to answer that question.',
      confidence: 'Medium',
      supportingQuote: '',
    };
  }

  const ranked = sentences.map((sentence, index) => {
    const lower = sentence.toLowerCase();
    const sTokens = new Set(tokenize(sentence));
    let score = 0;

    for (const token of qTokens) {
      if (sTokens.has(token)) score += 3;
      else if (lower.includes(token)) score += 1.5;
    }
    if (intent.numeric && /\d/.test(sentence)) score += 2;
    if (intent.when && /\b(19|20)\d{2}\b|\b(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(sentence)) score += 2;
    if (intent.who && /\b([A-Z][a-z]+ [A-Z][a-z]+|the [A-Z][a-z]+)\b/.test(sentence)) score += 1.5;
    if (intent.why && /\b(because|due to|as a result|driven|after|following|in order to)\b/i.test(sentence)) score += 1.5;
    if (intent.how && /\b(by|through|using|via|with)\b/i.test(sentence)) score += 0.75;
    if (index === 0) score += 0.5;

    return { sentence, index, score, overlap: qTokens.filter((t) => sTokens.has(t)).length };
  });

  // Meta questions ("key takeaways", "what happened", "why does this matter")
  // ask for the gist rather than a factual slot — answer with the two most
  // informative grounded sentences instead of a weak token match.
  const isMetaQuestion =
    /\b(takeaway|takeaways|summary|summarise|summarize|overview|main (idea|point|points)|gist|about|matter|important|what happened)\b/i.test(
      question
    );

  if (isMetaQuestion) {
    const informative = sentences
      .map((sentence, index) => ({
        sentence,
        index,
        base:
          (/\d/.test(sentence) ? 2 : 0) +
          Math.min(sentence.split(/\s+/).length / 30, 1) +
          (index === 0 ? 0.5 : 0) +
          (/\b(announced|said|reported|will|plans|expects|faces|warned|agreed|introduced|launched|signed|won|paid|record|because|due to)\b/i.test(
            sentence
          )
            ? 1
            : 0),
      }))
      .sort((a, b) => b.base - a.base);

    const chosen = informative
      .slice(0, 2)
      .sort((a, b) => a.index - b.index)
      .map((c) => c.sentence);

    return {
      answer: `Key takeaways from the article: ${chosen.join(' ')}`,
      confidence: 'High',
      supportingQuote: chosen[0],
    };
  }

  ranked.sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const overlapRatio = qTokens.length ? best.overlap / qTokens.length : 0;
  const confidence = best.score >= 4.5 || overlapRatio >= 0.5 ? 'High' : 'Medium';

  let answer;
  if (best.score <= 0.5) {
    answer =
      'The article does not directly address that question. Its main focus is: ' +
      best.sentence;
  } else {
    answer = `According to the article, ${best.sentence}`;
  }

  return {
    answer,
    confidence,
    supportingQuote: best.sentence,
  };
}
