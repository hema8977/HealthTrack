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
    <section className="space-y-4" aria-label="Analytics visualizations">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#172554]">30-Day Analytics</h2>
          <p className="text-xs text-slate-500">
            Computed in Python (Pandas &amp; NumPy) from stored patient symptom logs.
          </p>
        </div>
        {hasData && (
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#2563EB]">
            {analytics.records_in_window} logs in 30-day window
          </span>
        )}
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white py-14 text-center shadow-sm">
          <BarChart3 className="mb-2 h-9 w-9 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">No analytics data available yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Record symptom logs to visualize 30-day severity trends and distributions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Daily Average Severity Line Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#172554]">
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
                        borderRadius: '0.75rem',
                        borderColor: '#E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="average_severity"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#2563EB', strokeWidth: 2, stroke: '#FFFFFF' }}
                      activeDot={{ r: 6, fill: '#0D9488' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Symptom Frequency Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-1 text-sm font-semibold text-[#172554]">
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
                      borderRadius: '0.75rem',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#0D9488" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Severity Distribution Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-1 text-sm font-semibold text-[#172554]">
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
                      borderRadius: '0.75rem',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
