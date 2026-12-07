import { useCallback, useEffect, useState } from 'react';
import {
  extractApiError,
  fetchAiInsights,
  fetchAiSummary,
  fetchHealthStatus,
  fetchPatientAnalytics,
  fetchPatientIds,
  fetchPatientSymptoms,
} from '../services/api';

export function useHealthTrackData(patientId) {
  const [symptoms, setSymptoms] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [insights, setInsights] = useState(null);
  const [summary, setSummary] = useState(null);
  const [patientIds, setPatientIds] = useState(['demo-patient-001']);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshAll = useCallback(
    async (targetPatientId = patientId) => {
      const cleaned = (targetPatientId || '').trim();
      if (!cleaned) return;

      setLoading(true);
      setError('');

      try {
        const [healthRes, patientsRes, symptomsRes, analyticsRes, insightsRes, summaryRes] =
          await Promise.all([
            fetchHealthStatus(),
            fetchPatientIds(),
            fetchPatientSymptoms(cleaned),
            fetchPatientAnalytics(cleaned),
            fetchAiInsights(cleaned),
            fetchAiSummary(cleaned),
          ]);

        setHealth(healthRes);
        const mergedIds = Array.from(new Set(['demo-patient-001', ...patientsRes, cleaned]));
        setPatientIds(mergedIds);
        setSymptoms(symptomsRes);
        setAnalytics(analyticsRes);
        setInsights(insightsRes);
        setSummary(summaryRes);
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setLoading(false);
      }
    },
    [patientId]
  );

  useEffect(() => {
    refreshAll(patientId);
  }, [patientId, refreshAll]);

  return {
    symptoms,
    analytics,
    insights,
    summary,
    patientIds,
    health,
    loading,
    error,
    refreshAll,
  };
}
