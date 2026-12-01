import { useState } from 'react';
import { Send, Sparkles, Loader2, Quote } from 'lucide-react';
import { askArticle } from '../api/client.js';

const SUGGESTIONS = [
  'What are the key takeaways?',
  'Who is involved in this story?',
  'Why does this matter?',
];

export default function AskArticleBox({ article }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const ask = async (question) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    setError('');
    try {
      const result = await askArticle(article.id, trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: result.answer,
          quote: result.supportingQuote,
          confidence: result.confidence,
        },
      ]);
    } catch (err) {
      setError(err.message || 'Could not answer that right now.');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    ask(input);
  };

  return (
    <section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4" aria-label="Ask this article">
      <h3 className="mb-1 inline-flex items-center gap-2 font-semibold text-slate-900">
        <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
        Ask This Article
      </h3>
      <p className="mb-3 text-sm text-slate-600">
        Answers are grounded in the article text via the server-side Q&amp;A engine.
      </p>

      {messages.length === 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => ask(prompt)}
              disabled={loading}
              className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      <div className="max-h-72 space-y-3 overflow-y-auto" aria-live="polite">
        {messages.map((msg, i) =>
          msg.role === 'user' ? (
            <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-3 py-2 text-sm text-white">
              {msg.text}
            </div>
          ) : (
            <div key={i} className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
              <p>{msg.text}</p>
              {msg.quote && (
                <p className="mt-2 flex gap-1.5 border-l-2 border-indigo-300 pl-2 text-xs italic text-slate-500">
                  <Quote className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  {msg.quote}
                </p>
              )}
              {msg.confidence && (
                <span className="mt-2 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Confidence: {msg.confidence}
                </span>
              )}
            </div>
          )
        )}
        {loading && (
          <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Reading the article…
          </div>
        )}
      </div>

      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}

      <form onSubmit={onSubmit} className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this article…"
          aria-label="Your question"
          className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" /> Ask
        </button>
      </form>
    </section>
  );
}
