import React, { useState } from 'react';
import { Activity, LogOut, Menu, RefreshCw, Sparkles, UserCheck, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '#overview', label: 'Overview' },
  { href: '#record', label: 'Log & History' },
  { href: '#analytics', label: '30-Day Trends' },
  { href: '#insights', label: 'AI & ML Insights' },
  { href: '#assistant', label: 'Assistant' },
];

export default function Navbar({
  patientId,
  patientIds,
  onChangePatientId,
  health,
  loading,
  onRefresh,
  onSignOut,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 lg:px-8">
        {/* Brand */}
        <a href="#overview" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#172554] text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
            <Activity className="h-5 w-5 text-teal-300" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-[#172554]">
              HealthTrack
            </span>
            <span className="hidden text-[10px] font-medium text-slate-500 sm:block">
              Personal Symptom Intelligence
            </span>
          </div>
        </a>

        {/* Website Navigation Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main Website Navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50/70 hover:text-[#2563EB]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <span
            className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold xl:inline-flex ${
              health?.groq_configured
                ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
                : 'border-teal-200 bg-teal-50 text-[#0D9488]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {health?.groq_configured ? 'Groq AI' : 'Python Fallback'}
          </span>

          {/* Patient Switcher */}
          <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 sm:flex">
            <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
            <select
              aria-label="Active Patient ID"
              value={patientIds.includes(patientId) ? patientId : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  onChangePatientId(e.target.value);
                }
              }}
              className="bg-transparent text-xs font-semibold text-[#172554] focus:outline-none"
            >
              {patientIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh data"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#2563EB]' : ''}`} />
            <span className="hidden md:inline">Sync</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-5 py-3 lg:hidden animate-fade-in">
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#2563EB]"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
