import React from 'react';
import { CalendarClock, FileText } from 'lucide-react';
import { formatUtcTimestamp, getSeverityMeta } from '../../utils/formatters';

export default function SymptomHistoryTable({ symptoms, patientId }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#172554]">Symptom History</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Chronological log for <span className="font-semibold text-slate-700">{patientId}</span> (oldest at top, newest at bottom)
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {symptoms.length} {symptoms.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {symptoms.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
          <FileText className="mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">No symptom records found</p>
          <p className="mt-1 text-xs text-slate-500">
            Use the Symptom Recording form to add the first entry for {patientId}.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Date &amp; Time</th>
                <th className="py-3 pr-4">Symptom Description</th>
                <th className="py-3 pr-4">Severity</th>
                <th className="py-3">Indicator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {symptoms.map((item) => {
                const meta = getSeverityMeta(item.severity);
                return (
                  <tr key={item.id} className="transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                        {formatUtcTimestamp(item.timestamp)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      {item.symptom_description}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 font-semibold text-[#172554]">
                      {item.severity} / 10
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${meta.barClass}`}
                            style={{ width: `${item.severity * 10}%` }}
                          />
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
