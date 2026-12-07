import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, PlusCircle } from 'lucide-react';
import { createSymptomLog, extractApiError } from '../../services/api';
import { getSeverityMeta } from '../../utils/formatters';

export default function SymptomForm({ activePatientId, onSymptomCreated }) {
  const [patientId, setPatientId] = useState(activePatientId);
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    setPatientId(activePatientId);
  }, [activePatientId]);

  const severityMeta = getSeverityMeta(severity);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    setServerError('');
    setSuccessMessage('');

    const cleanedPatient = patientId.trim();
    const cleanedDesc = description.trim();

    if (!cleanedPatient) {
      setValidationError('Patient ID is required.');
      return;
    }
    if (!cleanedDesc) {
      setValidationError('Please enter a non-empty symptom description.');
      return;
    }
    if (severity < 1 || severity > 10) {
      setValidationError('Severity must be between 1 and 10.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSymptomLog({
        patient_id: cleanedPatient,
        symptom_description: cleanedDesc,
        severity: Number(severity),
      });

      setDescription('');
      setSeverity(5);
      setSuccessMessage(
        `Recorded "${created.symptom_description}" (severity ${created.severity}/10) for ${created.patient_id}.`
      );
      if (onSymptomCreated) {
        await onSymptomCreated(cleanedPatient);
      }
    } catch (err) {
      setServerError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="website-card p-6 sm:p-7 animate-fade-up">
      <div className="mb-5">
        <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
          Quick Entry
        </span>
        <h2 className="mt-2 text-lg font-bold text-[#172554]">Log a Symptom</h2>
        <p className="mt-1 text-xs text-slate-500">
          Timestamps are automatically generated in UTC by the HealthTrack backend.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="symptom-patient-id"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Patient ID
          </label>
          <input
            id="symptom-patient-id"
            type="text"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            placeholder="e.g. demo-patient-001"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
          />
        </div>

        <div>
          <label
            htmlFor="symptom-description"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Symptom Description
          </label>
          <textarea
            id="symptom-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe how you feel (e.g., Mild tension headache, Afternoon fatigue)"
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
          />
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="symptom-severity"
              className="text-xs font-semibold text-slate-700"
            >
              Severity Rating (1 – 10)
            </label>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors duration-200 ${severityMeta.badgeClass}`}
            >
              {severity}/10 • {severityMeta.label}
            </span>
          </div>
          <input
            id="symptom-severity"
            type="range"
            min={1}
            max={10}
            step={1}
            value={severity}
            onChange={(e) => setSeverity(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#2563EB]"
          />
          <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
            <span>1 (Minimal)</span>
            <span>5 (Moderate)</span>
            <span>10 (Severe)</span>
          </div>
        </div>

        {validationError && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 animate-fade-in">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {serverError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 animate-fade-in">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        {successMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 animate-fade-in">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
            <span>{successMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Recording Symptom...
            </>
          ) : (
            <>
              <PlusCircle className="h-4 w-4" />
              Submit Symptom Log
            </>
          )}
        </button>
      </form>
    </div>
  );
}
