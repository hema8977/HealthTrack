import React from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  FileSpreadsheet,
  Info,
  Sparkles,
} from 'lucide-react';
import { formatTrendLabel, formatUtcTimestamp } from '../../utils/formatters';

export default function AiInsightsPanel({ insights, summary }) {
  if (!insights) {
    return null;
  }

  const { stats, anomalyResult } = {
    stats: insights.statistics,
    anomalyResult: insights.anomaly_detection,
  };

  const isGroq = insights.source === 'groq';

  return (
    <section className="space-y-5" aria-label="AI and ML Insights">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#172554]">
            AI &amp; Machine Learning Insights
          </h2>
          <p className="text-xs text-slate-500">
            Three separate layers: Python Statistics, Scikit-learn Isolation Forest, and Groq Explanation.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            isGroq
              ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
              : 'border-teal-200 bg-teal-50 text-[#0D9488]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {isGroq
            ? `Groq LLM (${insights.model_used || 'configured'})`
            : 'Local Python Fallback'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1. Python Statistical Analytics Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#172554]">
                Python Statistical Analytics
              </h3>
              <p className="text-xs text-slate-500">Computed deterministically with Pandas &amp; NumPy</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-slate-500">Average Severity</dt>
              <dd className="mt-1 text-base font-bold text-[#172554]">
                {stats.average_severity !== null ? `${stats.average_severity} / 10` : '—'}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-slate-500">High / Low Severity</dt>
              <dd className="mt-1 text-base font-bold text-[#172554]">
                {stats.highest_severity !== null
                  ? `${stats.highest_severity} / ${stats.lowest_severity}`
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-slate-500">Recent vs Historical</dt>
              <dd className="mt-1 text-sm font-semibold text-[#172554]">
                {stats.recent_average_severity !== null && stats.historical_average_severity !== null
                  ? `${stats.recent_average_severity} vs ${stats.historical_average_severity}`
                  : 'Insufficient data'}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-slate-500">Overall Trend</dt>
              <dd className="mt-1 text-sm font-semibold text-[#0D9488]">
                {formatTrendLabel(stats.overall_trend)}
              </dd>
            </div>
          </dl>

          {stats.most_frequent_symptoms?.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-slate-600">
                Most Frequently Reported Symptoms
              </p>
              <div className="flex flex-wrap gap-2">
                {stats.most_frequent_symptoms.map((item) => (
                  <span
                    key={item.symptom}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                  >
                    {item.symptom} <strong className="text-[#172554]">({item.count}x)</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Scikit-learn Isolation Forest Anomaly Detection Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488]">
                <Cpu className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#172554]">
                  ML Anomaly Detection (Isolation Forest)
                </h3>
                <p className="text-xs text-slate-500">
                  {anomalyResult.observation_count} observation(s) evaluated (min {anomalyResult.minimum_required})
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                anomalyResult.status === 'insufficient_data'
                  ? 'bg-slate-100 text-slate-600'
                  : anomalyResult.anomaly_count > 0
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-teal-50 text-[#0D9488]'
              }`}
            >
              {anomalyResult.status === 'insufficient_data'
                ? 'Insufficient Data'
                : `${anomalyResult.anomaly_count} Flagged`}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-700">{anomalyResult.explanation}</p>

          {anomalyResult.anomalies?.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {anomalyResult.anomalies.map((anom) => (
                <li
                  key={anom.id}
                  className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold text-amber-900">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      {anom.symptom_description}
                    </span>
                    <span>Severity {anom.severity}/10</span>
                  </div>
                  <p className="mt-1 text-[11px] text-amber-800">
                    {formatUtcTimestamp(anom.timestamp)} • Score: {anom.anomaly_score}
                  </p>
                  <p className="mt-0.5 text-[11px] text-amber-900/90">{anom.reason}</p>
                </li>
              ))}
            </ul>
          ) : anomalyResult.status === 'completed' ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-teal-100 bg-teal-50/60 p-3 text-xs text-teal-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
              <span>No statistical severity outliers detected across recorded entries.</span>
            </div>
          ) : null}

          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            {anomalyResult.disclaimer}
          </p>
        </div>

        {/* 3. Natural-Language Explanation & Provider Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#172554]">
                  Natural-Language Summary &amp; Provider Visit Prep
                </h3>
                <p className="text-xs text-slate-500">
                  Generated from pre-calculated Python metrics ({isGroq ? 'Groq API' : 'Local Python Fallback'})
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Trend &amp; Pattern Explanation
                </p>
                <p className="text-sm leading-relaxed text-slate-700">
                  {insights.narrative_explanation}
                </p>
              </div>

              {summary && (
                <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
                    Concise Healthcare Provider Summary
                  </p>
                  <p className="text-sm leading-relaxed text-slate-700">{summary.summary}</p>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Suggested Questions for Your Healthcare Provider
              </p>
              <ul className="space-y-2">
                {insights.suggested_questions.map((question, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 rounded-lg bg-white p-2.5 text-xs leading-relaxed text-slate-700 shadow-sm"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                      {index + 1}
                    </span>
                    <span>{question}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
            <span>{insights.disclaimer}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
