import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  HeartPulse,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { fetchHealthStatus, fetchPatientIds } from '../services/api';

const HIGHLIGHTS = [
  {
    icon: BarChart3,
    title: '30-Day Trend Intelligence',
    desc: 'Track daily severity averages, symptom frequencies, and directional shifts.',
    color: 'bg-blue-50 text-[#2563EB]',
  },
  {
    icon: Cpu,
    title: 'ML Anomaly Detection',
    desc: 'Scikit-learn Isolation Forest flags unusual severity spikes automatically.',
    color: 'bg-teal-50 text-[#0D9488]',
  },
  {
    icon: Sparkles,
    title: 'Provider-Ready Summaries',
    desc: 'Plain-language recaps & doctor visit questions with local Python fallback.',
    color: 'bg-indigo-50 text-[#172554]',
  },
];

export default function LoginPage({ onLogin }) {
  const [patientId, setPatientId] = useState('demo-patient-001');
  const [displayName, setDisplayName] = useState('Alex Morgan');
  const [knownIds, setKnownIds] = useState(['demo-patient-001']);
  const [health, setHealth] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchHealthStatus(), fetchPatientIds()]).then(([hRes, pRes]) => {
      if (!active) return;
      if (hRes.status === 'fulfilled') setHealth(hRes.value);
      if (pRes.status === 'fulfilled' && Array.isArray(pRes.value)) {
        setKnownIds(Array.from(new Set(['demo-patient-001', ...pRes.value])));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = patientId.trim();
    if (!cleaned) {
      setError('Please enter a Patient ID to open your HealthTrack portal.');
      return;
    }
    setError('');
    setSubmitting(true);
    setTimeout(() => {
      onLogin({
        patientId: cleaned,
        displayName: displayName.trim() || cleaned,
      });
    }, 320);
  };

  const handleDemoQuickStart = () => {
    setError('');
    setPatientId('demo-patient-001');
    setSubmitting(true);
    setTimeout(() => {
      onLogin({
        patientId: 'demo-patient-001',
        displayName: displayName.trim() || 'Demo Patient',
      });
    }, 280);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F8FAFC] bg-subtle-grid">
      {/* Soft ambient background orbs */}
      <div
        className="pointer-events-none absolute -left-28 -top-28 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl animate-pulse-glow"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-teal-200/40 blur-3xl animate-pulse-glow"
        aria-hidden="true"
      />

      {/* Top minimal website header */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#172554] text-white shadow-md shadow-blue-900/15 transition-transform duration-300 hover:scale-105">
            <Activity className="h-5 w-5 text-teal-300" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-[#172554]">
              HealthTrack
            </span>
            <span className="ml-2 hidden rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] sm:inline-block">
              Patient Portal
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm backdrop-blur-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              health?.status === 'healthy'
                ? 'bg-[#0D9488] animate-pulse'
                : 'bg-amber-400'
            }`}
          />
          <span>
            {health?.status === 'healthy' ? 'System Online' : 'Connecting to API...'}
          </span>
        </div>
      </header>

      {/* Main Split Website Showcase & Sign-In */}
      <main className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 pb-16 pt-4 lg:grid-cols-12 lg:px-10 lg:py-12">
        {/* Left Editorial Column */}
        <div className="space-y-8 lg:col-span-7 animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB] shadow-sm">
            <HeartPulse className="h-4 w-4 text-[#0D9488]" />
            <span>AI-Powered Personal Symptom Journal &amp; Analytics</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight text-[#172554] sm:text-5xl lg:leading-[1.12]">
              Turn daily symptom logs into{' '}
              <span className="bg-gradient-to-r from-[#2563EB] to-[#0D9488] bg-clip-text text-transparent">
                clear health insights
              </span>
              .
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Record how you feel in seconds, visualize 30-day severity trends, surface
              unusual patterns with machine learning, and walk into every appointment
              prepared.
            </p>
          </div>

          {/* Floating live preview card */}
          <div className="max-w-lg animate-float-slow">
            <div className="glass-surface rounded-2xl p-5 shadow-lg shadow-slate-900/5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                  <span className="text-xs font-semibold text-[#172554]">
                    30-Day Health Snapshot Preview
                  </span>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                  Isolation Forest Ready
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">Avg Severity</p>
                  <p className="mt-0.5 text-lg font-bold text-[#172554]">4.0 / 10</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">Trend Signal</p>
                  <p className="mt-0.5 text-lg font-bold text-[#0D9488]">Stable</p>
                </div>
                <div className="rounded-xl bg-amber-50/80 p-3">
                  <p className="text-[11px] text-amber-800">Peak Flagged</p>
                  <p className="mt-0.5 text-lg font-bold text-amber-700">9 / 10</p>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Feature Pillars */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`website-card p-4 animate-fade-up`}
                  style={{ animationDelay: `${(idx + 1) * 90}ms` }}
                >
                  <div
                    className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${item.color}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-bold text-[#172554]">{item.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sign-In Portal Card */}
        <div className="lg:col-span-5 animate-fade-up delay-150">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
            <div className="mb-6">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
                <Lock className="h-3 w-3 text-[#2563EB]" />
                <span>Patient Workspace Access</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[#172554]">
                Sign in to HealthTrack
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Select a demo profile or enter any Patient ID to view your symptom journal
                and analytics.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-display-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Your Name <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="login-patient-id"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Patient ID
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Filters stored logs
                  </span>
                </div>
                <input
                  id="login-patient-id"
                  type="text"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  placeholder="Enter Patient ID (e.g. demo-patient-001)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm font-medium text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                />

                {/* Available patient chips */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Saved profiles:</span>
                  {knownIds.slice(0, 4).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPatientId(id)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                        patientId === id
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Opening HealthTrack...
                  </>
                ) : (
                  <>
                    <span>Enter HealthTrack Portal</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                or
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleDemoQuickStart}
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-semibold text-[#0D9488] transition hover:bg-teal-100/70"
            >
              <CheckCircle2 className="h-4 w-4" />
              One-Click Demo Sign In (demo-patient-001)
            </button>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-[11px] leading-relaxed text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
              <span>
                Educational demonstration portal. Patient ID selection filters demo logs
                and is not clinical authentication or medical diagnosis.
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
