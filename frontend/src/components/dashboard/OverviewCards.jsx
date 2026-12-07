import React from 'react';
import { Activity, ClipboardCheck, Clock, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { formatTrendLabel, formatUtcTimestamp, getSeverityMeta } from '../../utils/formatters';

export default function OverviewCards({ symptoms, analytics }) {
  const stats = analytics?.statistics;
  const totalLogs = symptoms.length;
  const avgSeverity = stats?.average_severity;
  const latestSymptom = symptoms.length > 0 ? symptoms[symptoms.length - 1] : null;
  const trend = stats?.overall_trend || 'insufficient_data';

  const TrendIcon =
    trend === 'increasing' ? TrendingUp : trend === 'decreasing' ? TrendingDown : Minus;

  const latestSeverityMeta = latestSymptom ? getSeverityMeta(latestSymptom.severity) : null;

  return (
    <section
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Overview metrics"
    >
      {/* Total Symptom Logs */}
      <div className="website-card p-5 animate-fade-up">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Symptom Logs
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <ClipboardCheck className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold tracking-tight text-[#172554]">
            {totalLogs}
          </span>
          <span className="text-xs text-slate-500">
            ({stats?.records_last_30_days ?? 0} in last 30d)
          </span>
        </div>
      </div>

      {/* Average Severity */}
      <div className="website-card p-5 animate-fade-up delay-75">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Average Severity
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488]">
            <Activity className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold tracking-tight text-[#172554]">
            {avgSeverity !== null && avgSeverity !== undefined ? avgSeverity.toFixed(2) : '—'}
          </span>
          <span className="text-xs text-slate-500">
            {avgSeverity !== null && avgSeverity !== undefined
              ? `/ 10 (Range ${stats.lowest_severity}–${stats.highest_severity})`
              : 'No logs yet'}
          </span>
        </div>
      </div>

      {/* Most Recent Symptom */}
      <div className="website-card p-5 animate-fade-up delay-150">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Most Recent Symptom
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#172554]">
            <Clock className="h-5 w-5" />
          </div>
        </div>
        {latestSymptom ? (
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <p
                className="truncate text-sm font-bold text-[#172554]"
                title={latestSymptom.symptom_description}
              >
                {latestSymptom.symptom_description}
              </p>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${latestSeverityMeta.badgeClass}`}
              >
                {latestSymptom.severity}/10
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {formatUtcTimestamp(latestSymptom.timestamp)}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">No symptoms recorded yet.</p>
        )}
      </div>

      {/* Overall Severity Trend */}
      <div className="website-card p-5 animate-fade-up delay-225">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Overall Trend
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <TrendIcon className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-xl font-extrabold text-[#172554]">
            {formatTrendLabel(trend)}
          </span>
          <p className="mt-1 text-xs text-slate-500">
            {stats?.trend_delta !== null && stats?.trend_delta !== undefined
              ? `Recent vs historical: ${stats.trend_delta >= 0 ? '+' : ''}${stats.trend_delta} pts`
              : 'Log at least 2 entries for trend'}
          </p>
        </div>
      </div>
    </section>
  );
}
