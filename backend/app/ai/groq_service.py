"""Groq LLM explanation service with deterministic Python fallback."""

import json
import logging
from typing import Any, Dict, List, Optional, Tuple

from groq import Groq

from app.core.config import get_settings
from app.schemas.symptom import AnomalyDetectionResult, StatisticalSummary

logger = logging.getLogger(__name__)

AI_DISCLAIMER = (
    "Informational summary only. HealthTrack is an educational symptom-tracking tool "
    "and does not provide medical diagnoses, prescriptions, or treatment advice. "
    "Always consult a qualified healthcare professional for medical decisions."
)

_SYSTEM_PROMPT = (
    "You are a cautious, helpful health-tracking assistant explaining a patient's "
    "self-recorded symptom statistics so they can prepare for a doctor's visit. "
    "Rules you must follow strictly:\n"
    "1. Never diagnose conditions, prescribe medications, or give treatment instructions.\n"
    "2. Never invent, alter, or recalculate numbers; rely strictly on the pre-calculated "
    "Python statistics and Isolation Forest anomaly outputs provided.\n"
    "3. Describe statistical anomalies cautiously as unusual variations in recorded "
    "severity, NOT as medical emergencies or clinical diagnoses.\n"
    "4. Keep language clear, empathetic, concise, and accessible to a non-technical patient."
)


def _build_minimal_payload(
    stats: StatisticalSummary,
    anomaly_result: AnomalyDetectionResult,
) -> Dict[str, Any]:
    """Construct the minimal anonymized statistical payload sent to Groq (no patient_id or PII)."""
    return {
        "total_records": stats.total_records,
        "records_last_30_days": stats.records_last_30_days,
        "average_severity": stats.average_severity,
        "highest_severity": stats.highest_severity,
        "lowest_severity": stats.lowest_severity,
        "recent_average_severity": stats.recent_average_severity,
        "historical_average_severity": stats.historical_average_severity,
        "overall_trend": stats.overall_trend,
        "trend_delta": stats.trend_delta,
        "top_symptoms": [
            {
                "symptom": item.symptom,
                "count": item.count,
                "average_severity": item.average_severity,
            }
            for item in stats.most_frequent_symptoms[:5]
        ],
        "anomaly_detection": {
            "status": anomaly_result.status,
            "observation_count": anomaly_result.observation_count,
            "anomaly_count": anomaly_result.anomaly_count,
            "anomalies": [
                {
                    "symptom": a.symptom_description,
                    "severity": a.severity,
                    "date": a.timestamp.strftime("%Y-%m-%d"),
                    "reason": a.reason,
                }
                for a in anomaly_result.anomalies[:5]
            ],
        },
    }


def _call_groq_chat(
    user_prompt: str,
    system_prompt: str = _SYSTEM_PROMPT,
    max_tokens: int = 450,
    temperature: float = 0.2,
) -> Optional[str]:
    """Invoke the official Groq SDK safely. Returns None if unavailable or on error."""
    settings = get_settings()
    if not settings.is_groq_configured:
        return None

    try:
        client = Groq(
            api_key=settings.groq_api_key.strip(),  # type: ignore[union-attr]
            timeout=settings.groq_timeout_seconds,
        )
        completion = client.chat.completions.create(
            model=settings.groq_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        content = completion.choices[0].message.content
        return content.strip() if content else None
    except Exception as exc:
        logger.warning("Groq API call failed; falling back to local Python summary: %s", exc)
        return None


def _default_doctor_questions(
    stats: StatisticalSummary,
    anomaly_result: AnomalyDetectionResult,
) -> List[str]:
    """Generate relevant, non-diagnostic discussion questions based on computed stats."""
    if stats.total_records == 0:
        return [
            "Which symptoms would be most helpful for me to track before my next appointment?",
            "What symptom severity scale or timing details should I note each day?",
        ]

    questions: List[str] = []
    if stats.most_frequent_symptoms:
        top_sym = stats.most_frequent_symptoms[0].symptom
        questions.append(
            f"I logged '{top_sym}' {stats.most_frequent_symptoms[0].count} time(s). "
            f"Could we discuss potential triggers or patterns behind this recurring symptom?"
        )
    if stats.overall_trend == "increasing":
        questions.append(
            f"My recent symptom severity average ({stats.recent_average_severity}/10) is higher "
            f"than my earlier average ({stats.historical_average_severity}/10). What should I monitor?"
        )
    elif stats.overall_trend == "decreasing":
        questions.append(
            f"My recent severity average ({stats.recent_average_severity}/10) has decreased compared "
            f"to earlier logs ({stats.historical_average_severity}/10). Should I continue my current tracking routine?"
        )
    else:
        questions.append(
            f"My overall symptom severity has averaged {stats.average_severity}/10 across "
            f"{stats.total_records} logs. Are there additional context notes I should record?"
        )

    if anomaly_result.anomaly_count > 0:
        first_anomaly = anomaly_result.anomalies[0]
        questions.append(
            f"I had an unusually high or distinct entry ('{first_anomaly.symptom_description}' at "
            f"severity {first_anomaly.severity}/10). What warning signs should prompt earlier follow-up?"
        )
    else:
        questions.append(
            "Are there any specific symptom changes or thresholds I should watch for between visits?"
        )
    return questions[:4]


def _fallback_insights_narrative(
    stats: StatisticalSummary,
    anomaly_result: AnomalyDetectionResult,
) -> str:
    """Deterministic Python-generated explanation when Groq is unavailable."""
    if stats.total_records == 0:
        return (
            "No symptom logs are available yet for this patient ID. Once symptoms are recorded, "
            "HealthTrack will compute severity trends, symptom frequency breakdowns, and statistical "
            "anomaly checks."
        )

    trend_text = {
        "increasing": "an upward trend in recent severity compared to earlier logs",
        "decreasing": "a downward trend in recent severity compared to earlier logs",
        "stable": "a relatively stable severity pattern over time",
        "insufficient_data": "too few observations to establish a multi-point trend yet",
    }[stats.overall_trend]

    top_symptom_text = (
        f"The most frequently reported symptom is '{stats.most_frequent_symptoms[0].symptom}' "
        f"({stats.most_frequent_symptoms[0].count} time(s), average severity "
        f"{stats.most_frequent_symptoms[0].average_severity}/10)."
        if stats.most_frequent_symptoms
        else ""
    )

    if anomaly_result.status == "insufficient_data":
        anomaly_text = (
            f"Anomaly detection requires at least {anomaly_result.minimum_required} logs "
            f"(currently {anomaly_result.observation_count})."
        )
    elif anomaly_result.anomaly_count > 0:
        anomaly_text = (
            f"Statistical anomaly detection flagged {anomaly_result.anomaly_count} unusual "
            f"severity entry(s) that stand out from the patient's typical baseline; these are "
            f"statistical variations to discuss with a clinician rather than medical diagnoses."
        )
    else:
        anomaly_text = (
            "Statistical anomaly detection found no unusual severity spikes or drops relative "
            "to the patient's recorded baseline."
        )

    return (
        f"Across {stats.total_records} recorded symptom log(s) ({stats.records_last_30_days} in "
        f"the last 30 days), the average severity is {stats.average_severity}/10 (ranging from "
        f"{stats.lowest_severity}/10 to {stats.highest_severity}/10), showing {trend_text}. "
        f"{top_symptom_text} {anomaly_text}"
    ).strip()


def generate_insights_narrative(
    stats: StatisticalSummary,
    anomaly_result: AnomalyDetectionResult,
) -> Tuple[str, List[str], str, Optional[str]]:
    """Return (narrative, suggested_questions, source, model_used)."""
    questions = _default_doctor_questions(stats, anomaly_result)
    if stats.total_records == 0:
        return (_fallback_insights_narrative(stats, anomaly_result), questions, "fallback", None)

    settings = get_settings()
    payload = _build_minimal_payload(stats, anomaly_result)
    prompt = (
        "Based strictly on these pre-calculated aggregated symptom statistics (do not compute "
        "new statistics or identify any individual), write:\n"
        "1) A clear 3-4 sentence plain-language explanation of the overall symptom trend, "
        "most frequent symptoms, and any statistical anomalies.\n"
        "2) Three concise, non-diagnostic questions the patient can bring to a healthcare provider.\n\n"
        "Respond in JSON with exact keys: "
        '{"narrative": "...", "questions": ["...", "...", "..."]}.\n\n'
        f"Aggregated Statistics:\n{json.dumps(payload, indent=2)}"
    )

    raw = _call_groq_chat(prompt, max_tokens=500)
    if raw:
        try:
            cleaned = raw
            if "```" in cleaned:
                cleaned = cleaned.split("```")[1]
                if cleaned.startswith("json"):
                    cleaned = cleaned[4:]
            parsed = json.loads(cleaned.strip())
            narrative = str(parsed.get("narrative", "")).strip()
            parsed_questions = [
                str(q).strip() for q in parsed.get("questions", []) if str(q).strip()
            ]
            if narrative:
                return (
                    narrative,
                    parsed_questions[:4] if parsed_questions else questions,
                    "groq",
                    settings.groq_model,
                )
        except Exception:
            # If Groq returned plain prose instead of valid JSON, still surface the prose
            if len(raw) > 20:
                return (raw, questions, "groq", settings.groq_model)

    return (_fallback_insights_narrative(stats, anomaly_result), questions, "fallback", None)


def generate_patient_summary(
    stats: StatisticalSummary,
    anomaly_result: AnomalyDetectionResult,
) -> Tuple[str, List[str], List[str], str, Optional[str]]:
    """Return (summary, highlights, suggested_questions, source, model_used)."""
    questions = _default_doctor_questions(stats, anomaly_result)

    if stats.total_records == 0:
        return (
            "No symptom records have been logged yet. Add symptom entries to generate a "
            "provider-ready activity summary.",
            ["0 symptom logs recorded"],
            questions,
            "fallback",
            None,
        )

    highlights = [
        f"Total Logs: {stats.total_records} ({stats.records_last_30_days} in last 30 days)",
        f"Average Severity: {stats.average_severity}/10 (Range: {stats.lowest_severity}-{stats.highest_severity}/10)",
        f"Overall Trend: {stats.overall_trend.replace('_', ' ').title()}",
    ]
    if stats.most_frequent_symptoms:
        top = stats.most_frequent_symptoms[0]
        highlights.append(f"Most Frequent: {top.symptom} ({top.count}x, avg {top.average_severity}/10)")
    if anomaly_result.status == "completed":
        highlights.append(f"Statistical Anomalies Flagged: {anomaly_result.anomaly_count}")

    settings = get_settings()
    payload = _build_minimal_payload(stats, anomaly_result)
    prompt = (
        "Write a concise, patient-friendly health activity summary (4-5 sentences max) suitable "
        "for sharing with a healthcare provider at a routine checkup. Mention the overall trend, "
        "most frequent symptoms, and cautious context on any statistical anomalies. "
        "Do not diagnose or recommend treatments.\n\n"
        f"Aggregated Statistics:\n{json.dumps(payload, indent=2)}"
    )

    raw = _call_groq_chat(prompt, max_tokens=380)
    if raw:
        return (raw, highlights, questions, "groq", settings.groq_model)

    fallback_summary = _fallback_insights_narrative(stats, anomaly_result)
    return (fallback_summary, highlights, questions, "fallback", None)
