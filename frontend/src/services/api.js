import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractApiError(error) {
  if (error?.response?.data?.detail) {
    const detail = error.response.data.detail;
    if (Array.isArray(detail)) {
      return detail.map((item) => item.msg || JSON.stringify(item)).join(' ');
    }
    if (typeof detail === 'string') {
      return detail;
    }
  }
  if (error?.message) {
    return error.message;
  }
  return 'Unable to reach the HealthTrack backend server.';
}

export async function fetchHealthStatus() {
  const { data } = await apiClient.get('/api/health');
  return data;
}

export async function fetchPatientIds() {
  const { data } = await apiClient.get('/api/patients');
  return data;
}

export async function fetchPatientSymptoms(patientId) {
  const { data } = await apiClient.get(`/api/symptoms/${encodeURIComponent(patientId)}`);
  return data;
}

export async function createSymptomLog(payload) {
  const { data } = await apiClient.post('/api/symptoms', payload);
  return data;
}

export async function fetchPatientAnalytics(patientId) {
  const { data } = await apiClient.get(`/api/analytics/${encodeURIComponent(patientId)}`);
  return data;
}

export async function fetchAiInsights(patientId) {
  const { data } = await apiClient.get(`/api/ai/insights/${encodeURIComponent(patientId)}`);
  return data;
}

export async function fetchAiSummary(patientId) {
  const { data } = await apiClient.get(`/api/ai/summary/${encodeURIComponent(patientId)}`);
  return data;
}

export async function askAiAssistant(patientId, question) {
  const { data } = await apiClient.post(
    `/api/ai/assistant/${encodeURIComponent(patientId)}`,
    { question }
  );
  return data;
}
