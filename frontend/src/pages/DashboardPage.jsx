import React, { useState } from 'react';
import { AlertCircle, Loader2, Menu, RefreshCw } from 'lucide-react';
import Sidebar from '../components/dashboard/Sidebar';
import OverviewCards from '../components/dashboard/OverviewCards';
import SymptomForm from '../components/symptoms/SymptomForm';
import SymptomHistoryTable from '../components/symptoms/SymptomHistoryTable';
import AnalyticsCharts from '../components/analytics/AnalyticsCharts';
import AiInsightsPanel from '../components/ai/AiInsightsPanel';
import AiAssistantPanel from '../components/ai/AiAssistantPanel';
import { useHealthTrackData } from '../hooks/useHealthTrackData';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [activePatientId, setActivePatientId] = useState('demo-patient-001');
  const [mobileOpen, setMobileOpen] = useState(false);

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
      setActivePatientId(submittedPatientId);
    } else {
      await refreshAll(submittedPatientId);
    }
  };

  const showAll = activeTab === 'overview';

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        patientId={activePatientId}
        patientIds={patientIds}
        onChangePatientId={setActivePatientId}
        health={health}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-[#172554]">
                Patient Symptom &amp; Health Analytics
              </h1>
              <p className="text-xs text-slate-500">
                Viewing records for{' '}
                <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-[#2563EB]">
                  {activePatientId}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden rounded-full border px-3 py-1 text-xs font-medium sm:inline-flex ${
                health?.groq_configured
                  ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
                  : 'border-teal-200 bg-teal-50 text-[#0D9488]'
              }`}
            >
              {health?.groq_configured ? 'Groq AI Enabled' : 'Local Python Fallback Mode'}
            </span>
            <button
              type="button"
              onClick={() => refreshAll(activePatientId)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-5 lg:p-8">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Unable to load patient data</p>
                <p className="text-xs">{error}</p>
              </div>
            </div>
          )}

          {loading && !analytics ? (
            <div className="flex items-center justify-center py-20 text-sm text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#2563EB]" />
              Loading HealthTrack dashboard...
            </div>
          ) : (
            <>
              <OverviewCards symptoms={symptoms} analytics={analytics} />

              {(showAll || activeTab === 'symptoms') && (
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
              )}

              {(showAll || activeTab === 'analytics') && (
                <AnalyticsCharts analytics={analytics} />
              )}

              {(showAll || activeTab === 'insights') && (
                <AiInsightsPanel insights={insights} summary={summary} />
              )}

              {(showAll || activeTab === 'assistant') && (
                <AiAssistantPanel patientId={activePatientId} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
