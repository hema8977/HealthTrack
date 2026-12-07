import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  ClipboardList,
  LayoutDashboard,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'symptoms', label: 'Record & History', icon: ClipboardList },
  { id: 'analytics', label: '30-Day Analytics', icon: BarChart3 },
  { id: 'insights', label: 'AI & ML Insights', icon: Sparkles },
  { id: 'assistant', label: 'AI Health Assistant', icon: Bot },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  patientId,
  patientIds,
  onChangePatientId,
  health,
  mobileOpen,
  onCloseMobile,
}) {
  const [customId, setCustomId] = React.useState(patientId);

  React.useEffect(() => {
    setCustomId(patientId);
  }, [patientId]);

  const handleApplyPatient = (e) => {
    e.preventDefault();
    const trimmed = customId.trim();
    if (trimmed) {
      onChangePatientId(trimmed);
      onCloseMobile();
    }
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-[#172554] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] shadow-sm">
              <Activity className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-lg font-bold tracking-tight text-white">
                HealthTrack
              </span>
              <span className="block text-xs text-blue-200">
                Symptom Analytics Platform
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-blue-200 hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Patient Selector */}
        <div className="border-b border-white/10 px-5 py-4">
          <label
            htmlFor="sidebar-patient-select"
            className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-200"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#0D9488]" />
            Active Patient ID
          </label>
          <select
            id="sidebar-patient-select"
            value={patientIds.includes(patientId) ? patientId : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') {
                onChangePatientId(e.target.value);
                onCloseMobile();
              }
            }}
            className="mb-2.5 w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white focus:border-[#0D9488] focus:outline-none"
          >
            {patientIds.map((id) => (
              <option key={id} value={id} className="bg-[#172554] text-white">
                {id}
              </option>
            ))}
          </select>

          <form onSubmit={handleApplyPatient} className="flex gap-1.5">
            <input
              type="text"
              value={customId}
              onChange={(e) => setCustomId(e.target.value)}
              placeholder="Switch or enter ID..."
              aria-label="Enter patient ID"
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white placeholder-blue-200/60 focus:border-[#0D9488] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-600"
            >
              Load
            </button>
          </form>
          <p className="mt-2 text-[11px] leading-relaxed text-blue-200/75">
            Patient ID filters demo records only and is not authentication.
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-4 py-5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* System Status & Disclaimer Footer */}
        <div className="border-t border-white/10 p-5 text-xs">
          <div className="mb-3 flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
            <span className="text-blue-200">Backend API</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.status === 'healthy' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {health?.status === 'healthy' ? 'Connected' : 'Checking'}
            </span>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-white/5 p-3 text-[11px] leading-relaxed text-blue-200/80">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
            <span>
              Educational demonstration only. Not a medical diagnosis or emergency tool.
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
