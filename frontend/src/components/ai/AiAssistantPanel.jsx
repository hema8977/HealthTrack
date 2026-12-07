import React, { useEffect, useState } from 'react';
import { Bot, Info, Loader2, Send, Sparkles, User } from 'lucide-react';
import { askAiAssistant, extractApiError } from '../../services/api';

const QUICK_PROMPTS = [
  'What symptoms have I reported most frequently?',
  'How has my average severity changed?',
  'Summarize my last 30 days.',
  'What questions can I discuss with my doctor?',
];

export default function AiAssistantPanel({ patientId }) {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: `Hello! Ask me anything about ${patientId}'s recorded symptom history, trends, or questions to bring to a healthcare provider.`,
        source: null,
      },
    ]);
    setError('');
  }, [patientId]);

  const sendQuestion = async (textToSend) => {
    const cleaned = textToSend.trim();
    if (!cleaned || loading) return;

    setError('');
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: cleaned,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await askAiAssistant(patientId, cleaned);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          source: res.source,
          modelUsed: res.model_used,
          recordsReferenced: res.records_referenced,
        },
      ]);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(question);
  };

  return (
    <section
      className="website-card p-6 sm:p-7 animate-fade-up"
      aria-label="AI Symptom History Assistant"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#172554] text-white shadow-sm">
            <Bot className="h-5 w-5 text-teal-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#172554]">AI Symptom Assistant</h2>
            <p className="text-xs text-slate-500">
              Grounded strictly in <span className="font-semibold text-slate-700">{patientId}</span>&apos;s stored logs and Python analytics
            </p>
          </div>
        </div>
      </div>

      {/* Suggested Question Chips */}
      <div className="mb-4 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => sendQuestion(prompt)}
            className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB] disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="mb-4 max-h-80 space-y-3 overflow-y-auto rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 animate-fade-up ${
              msg.role === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                msg.role === 'user'
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#0D9488] text-white'
              }`}
            >
              {msg.role === 'user' ? (
                <User className="h-3.5 w-3.5" />
              ) : (
                <Bot className="h-3.5 w-3.5" />
              )}
            </div>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${
                msg.role === 'user'
                  ? 'bg-[#2563EB] text-white'
                  : 'border border-slate-200 bg-white text-slate-800'
              }`}
            >
              <p className="whitespace-pre-line">{msg.text}</p>
              {msg.role === 'assistant' && msg.source && (
                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-1.5 text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-[#0D9488]">
                    <Sparkles className="h-3 w-3" />
                    {msg.source === 'groq'
                      ? `Groq (${msg.modelUsed || 'LLM'})`
                      : 'Local Python Fallback'}
                  </span>
                  <span>• {msg.recordsReferenced} log(s) referenced</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
            <span>Analyzing recorded symptom history...</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about your recorded symptoms, frequency, or 30-day trends..."
          aria-label="Ask AI assistant"
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>

      <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
        <span>
          Disclaimer: Assistant responses are strictly informational summaries of recorded logs and are not medical diagnoses, prescriptions, or treatment instructions.
        </span>
      </div>
    </section>
  );
}
