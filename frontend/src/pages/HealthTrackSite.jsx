import React from 'react';
import { AlertCircle, ArrowDown, Bot, HeartPulse, Loader2, ShieldAlert } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import OverviewCards from '../components/dashboard/OverviewCards';
import SymptomForm from '../components/symptoms/SymptomForm';
import SymptomHistoryTable from '../components/symptoms/SymptomHistoryTable';
import AnalyticsCharts from '../components/analytics/AnalyticsCharts';
import AiInsightsPanel from '../components/ai/AiInsightsPanel';
import AiAssistantPanel from '../components/ai/AiAssistantPanel';
import { useHealthTrackData } from '../hooks/useHealthTrackData';

export default function HealthTrackSite({ session, onChangePatientId, onSignOut }) {
  const activePatientId = session.patientId;
  const displayName = session.displayName || activePatientId;

  const {
    symptoms,
    analytics,
    insights,
    summary,
    patientIds,
    health,
    loading,
    error,
    refreshAll,
  } = useHealthTrackData(activePatientId);

  const handleSymptomCreated = async (submittedPatientId) => {
    if (submittedPatientId !== activePatientId) {
      onChangePatientId(submittedPatientId);
    } else {
      await refreshAll(submittedPatientId);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Navbar
        patientId={activePatientId}
        patientIds={patientIds}
        onChangePatientId={onChangePatientId}
        health={health}
        loading={loading}
        onRefresh={() => refreshAll(activePatientId)}
        onSignOut={onSignOut}
      />

      {/* Editorial Hero Banner */}
      <section
        id="overview"
        className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-[#F8FAFC] to-[#F8FAFC] bg-subtle-grid"
      >
        <div
          className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-blue-100/50 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-1/4 h-56 w-56 rounded-full bg-teal-100/40 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-5 pb-10 pt-10 lg:px-8 lg:pt-12">
          <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end animate-fade-up">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-[#2563EB] shadow-sm">
                <HeartPulse className="h-3.5 w-3.5 text-[#0D9488]" />
                <span>Active Patient: {activePatientId}</span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#172554] sm:text-4xl">
                Welcome back, {displayName}
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Track your daily symptoms, explore 30-day statistical trends, and review
                machine-learning anomaly checks before your next healthcare visit.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#record"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700"
              >
                <span>Log a Symptom</span>
                <ArrowDown className="h-4 w-4" />
              </a>
              <a
                href="#assistant"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#172554] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D9488] hover:text-[#0D9488]"
              >
                <Bot className="h-4 w-4 text-[#0D9488]" />
                <span>Ask AI Assistant</span>
              </a>
            </div>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Unable to load patient data</p>
                <p className="text-xs">{error}</p>
              </div>
            </div>
          )}

          {loading && !analytics ? (
            <div className="flex items-center justify-center py-16 text-sm text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#2563EB]" />
              Loading your HealthTrack insights...
            </div>
          ) : (
            <OverviewCards symptoms={symptoms} analytics={analytics} />
          )}
        </div>
      </section>

      {/* Main Website Sections */}
      {!(loading && !analytics) && (
        <main className="mx-auto max-w-7xl space-y-14 px-5 py-10 lg:px-8 lg:py-12">
          {/* Section 1: Record Symptom & History */}
          <section id="record" className="scroll-mt-24">
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="xl:col-span-4">
                <SymptomForm
                  activePatientId={activePatientId}
                  onSymptomCreated={handleSymptomCreated}
                />
              </div>
              <div className="xl:col-span-8">
                <SymptomHistoryTable
                  symptoms={symptoms}
                  patientId={activePatientId}
                />
              </div>
            </div>
          </section>

          {/* Section 2: 30-Day Recharts Analytics */}
          <div id="analytics" className="scroll-mt-24">
            <AnalyticsCharts analytics={analytics} />
          </div>

          {/* Section 3: AI & ML Insights */}
          <div id="insights" className="scroll-mt-24">
            <AiInsightsPanel insights={insights} summary={summary} />
          </div>

          {/* Section 4: AI Assistant */}
          <div id="assistant" className="scroll-mt-24">
            <AiAssistantPanel patientId={activePatientId} />
          </div>
        </main>
      )}

      {/* Website Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-slate-500 sm:flex-row sm:items-center lg:px-8">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
            <p>
              <strong className="text-[#172554]">HealthTrack</strong> — Educational
              demonstration platform. Not clinically validated and not a substitute for
              professional medical diagnosis or treatment. Patient ID filtering is not
              authentication.
            </p>
          </div>
          <a
            href="#overview"
            className="shrink-0 font-semibold text-[#2563EB] hover:underline"
          >
            Back to top
          </a>
        </div>
      </footer>
    </div>
  );
}
