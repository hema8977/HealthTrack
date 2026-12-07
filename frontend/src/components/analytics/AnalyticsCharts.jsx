import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatShortDate } from '../../utils/formatters';

export default function AnalyticsCharts({ analytics }) {
  const dailyData = (analytics?.daily_averages || []).map((pt) => ({
    ...pt,
    label: formatShortDate(pt.date),
  }));

  const frequencyData = analytics?.statistics?.symptom_frequency_distribution || [];
  const severityDistData = analytics?.statistics?.severity_distribution || [];

  const hasData = (analytics?.total_records || 0) > 0;

  return (
    <section className="space-y-5 animate-fade-up" aria-label="Analytics visualizations">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-[#2563EB]">
            Python Statistical Engine
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#172554]">
            30-Day Health Trends &amp; Distributions
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Computed deterministically in Python (Pandas &amp; NumPy) from stored patient logs.
          </p>
        </div>
        {hasData && (
          <span className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-[#2563EB]">
            {analytics.records_in_window} logs in 30-day window
          </span>
        )}
      </div>

      {!hasData ? (
        <div className="website-card flex flex-col items-center justify-center border-dashed py-14 text-center">
          <BarChart3 className="mb-2 h-9 w-9 text-slate-400" />
          <p className="text-sm font-semibold text-slate-700">No analytics data available yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Record symptom logs to visualize 30-day severity trends and distributions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Daily Average Severity Line Chart */}
          <div className="website-card p-6 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#172554]">
                  Daily Average Symptom Severity (Last 30 Days)
                </h3>
                <p className="text-xs text-slate-500">
                  Chronological daily averages excluding future entries
                </p>
              </div>
            </div>
            {dailyData.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                No entries recorded within the last 30 days.
              </p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      stroke="#CBD5E1"
                    />
                    <YAxis
                      domain={[0, 10]}
                      ticks={[1, 2, 4, 6, 8, 10]}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      stroke="#CBD5E1"
                    />
                    <Tooltip
                      formatter={(value, _name, props) => [
                        `${value}/10 (${props.payload.record_count} log${
                          props.payload.record_count === 1 ? '' : 's'
                        })`,
                        'Avg Severity',
                      ]}
                      labelFormatter={(_label, payload) =>
                        payload?.[0]?.payload?.date || _label
                      }
                      contentStyle={{
                        borderRadius: '0.85rem',
                        borderColor: '#E2E8F0',
                        fontSize: '12px',
                        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="average_severity"
                      stroke="#2563EB"
                      strokeWidth={3}
                      dot={{ r: 4.5, fill: '#2563EB', strokeWidth: 2, stroke: '#FFFFFF' }}
                      activeDot={{ r: 7, fill: '#0D9488' }}
                      isAnimationActive
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Symptom Frequency Chart */}
          <div className="website-card p-6">
            <h3 className="mb-1 text-base font-bold text-[#172554]">
              Symptom Frequency
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Count of reported occurrences per symptom
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={frequencyData.slice(0, 6)}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis
                    type="category"
                    dataKey="symptom"
                    width={130}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <Tooltip
                    formatter={(value, _name, props) => [
                      `${value} log(s) • Avg ${props.payload.average_severity}/10`,
                      'Frequency',
                    ]}
                    contentStyle={{
                      borderRadius: '0.85rem',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#0D9488" radius={[0, 8, 8, 0]} isAnimationActive />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Severity Distribution Chart */}
          <div className="website-card p-6">
            <h3 className="mb-1 text-base font-bold text-[#172554]">
              Severity Distribution (1–10)
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Number of logs recorded at each severity level
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityDistData} margin={{ top: 5, right: 15, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="severity" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(value) => [`${value} log(s)`, 'Count']}
                    labelFormatter={(label) => `Severity Level ${label}/10`}
                    contentStyle={{
                      borderRadius: '0.85rem',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[8, 8, 0, 0]} isAnimationActive />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
