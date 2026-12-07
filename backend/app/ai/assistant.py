"""Patient-history AI Assistant grounded strictly in stored records and Python analytics."""

import json
from datetime import datetime, timezone
from typing import Any, Dict, List

from app.ai.analytics import compute_patient_analytics
from app.ai.anomaly_detection import detect_symptom_anomalies
from app.ai.groq_service import (
    AI_DISCLAIMER,
    _build_minimal_payload,
    _call_groq_chat,
    _default_doctor_questions,
)
from app.core.config import get_settings
from app.models.symptom import SymptomLog
from app.schemas.symptom import AnomalyDetectionResult, AssistantResponse, StatisticalSummary


def _fallback_answer(
    question: str,
    stats: StatisticalSummary,
    anomaly_result: AnomalyDetectionResult,
    records: List[SymptomLog],
) -> str:
    """Rule-based grounded Python fallback answer using real patient statistics."""
    if stats.total_records == 0:
        return (
            "There are currently no symptom logs recorded for this patient ID, so I cannot "
            "summarize symptom frequencies, severity trends, or anomalies yet. Once you log at "
            "least one symptom, ask again and I will analyze your recorded history."
        )

    q = question.lower()

    if any(kw in q for kw in ["frequent", "most", "common", "often", "top"]):
        if not stats.most_frequent_symptoms:
            return "No symptom frequency data is available yet."
        lines = [
            f"- {item.symptom}: reported {item.count} time(s) (avg severity {item.average_severity}/10)"
            for item in stats.most_frequent_symptoms[:5]
        ]
        return (
            "Based on your recorded symptom history, here are your most frequently logged symptoms:\n"
            + "\n".join(lines)
        )

    if any(kw in q for kw in ["change", "trend", "average", "worse", "better", "severity"]):
        if stats.recent_average_severity is not None and stats.historical_average_severity is not None:
            return (
                f"Across all {stats.total_records} logged entries, your overall average severity is "
                f"{stats.average_severity}/10 (lowest: {stats.lowest_severity}/10, highest: "
                f"{stats.highest_severity}/10). Comparing the earlier half of your history "
                f"(avg {stats.historical_average_severity}/10) with the more recent half "
                f"(avg {stats.recent_average_severity}/10), your overall trend is classified as "
                f"'{stats.overall_trend}' (change of {stats.trend_delta:+.2f} points)."
            )
        return (
            f"You have {stats.total_records} recorded entry with a severity of "
            f"{stats.average_severity}/10. More entries are needed to compare changes over time."
        )

    if any(kw in q for kw in ["doctor", "provider", "question", "discuss", "appointment"]):
        questions = _default_doctor_questions(stats, anomaly_result)
        return (
            "Here are some questions you can consider discussing with your healthcare provider "
            "based on your recorded symptom logs:\n"
            + "\n".join(f"- {item}" for item in questions)
        )

    if any(kw in q for kw in ["anomal", "unusual", "spike", "outlier"]):
        if anomaly_result.status == "insufficient_data":
            return anomaly_result.explanation
        if anomaly_result.anomalies:
            details = "\n".join(
                f"- {a.timestamp.strftime('%Y-%m-%d')}: '{a.symptom_description}' (severity {a.severity}/10)"
                for a in anomaly_result.anomalies
            )
            return (
                f"{anomaly_result.explanation}\nFlagged observations:\n{details}\n"
                f"Note: {anomaly_result.disclaimer}"
            )
        return anomaly_result.explanation

    # Default comprehensive 30-day & overall summary
    latest = records[-1]
    latest_ts = (
        latest.timestamp.replace(tzinfo=timezone.utc)
        if latest.timestamp.tzinfo is None
        else latest.timestamp
    )
    top_symptom = (
        f"'{stats.most_frequent_symptoms[0].symptom}' ({stats.most_frequent_symptoms[0].count}x)"
        if stats.most_frequent_symptoms
        else "N/A"
    )
    return (
        f"In the last 30 days, you logged {stats.records_last_30_days} symptom entry(s) "
        f"({stats.total_records} total). Your overall average severity is {stats.average_severity}/10 "
        f"(range {stats.lowest_severity}-{stats.highest_severity}/10), with an overall trend of "
        f"'{stats.overall_trend}'. Your most frequently reported symptom is {top_symptom}, and your "
        f"most recent entry was '{latest.symptom_description}' (severity {latest.severity}/10 on "
        f"{latest_ts.strftime('%Y-%m-%d %H:%M UTC')})."
    )


def answer_patient_question(
    patient_id: str,
    question: str,
    records: List[SymptomLog],
) -> AssistantResponse:
    """Answer a question strictly using the patient's stored records and calculated stats."""
    now_utc = datetime.now(timezone.utc)
    analytics = compute_patient_analytics(patient_id, records, window_days=30, now_utc=now_utc)
    anomaly_result = detect_symptom_anomalies(records, now_utc=now_utc)
    stats = analytics.statistics

    non_future_records = [
        r
        for r in records
        if (r.timestamp.replace(tzinfo=timezone.utc) if r.timestamp.tzinfo is None else r.timestamp)
        <= now_utc
    ]

    context_snapshot: Dict[str, Any] = {
        "total_records": stats.total_records,
        "records_last_30_days": stats.records_last_30_days,
        "average_severity": stats.average_severity,
        "overall_trend": stats.overall_trend,
        "anomaly_count": anomaly_result.anomaly_count,
    }

    if stats.total_records == 0:
        return AssistantResponse(
            patient_id=patient_id,
            question=question,
            answer=_fallback_answer(question, stats, anomaly_result, non_future_records),
            source="fallback",
            model_used=None,
            records_referenced=0,
            disclaimer=AI_DISCLAIMER,
            context_snapshot=context_snapshot,
        )

    settings = get_settings()
    aggregated_payload = _build_minimal_payload(stats, anomaly_result)
    # Include only minimal recent non-PII timeline items (date, symptom, severity)
    aggregated_payload["recent_entries"] = [
        {
            "date": (
                r.timestamp.replace(tzinfo=timezone.utc)
                if r.timestamp.tzinfo is None
                else r.timestamp
            ).strftime("%Y-%m-%d"),
            "symptom": r.symptom_description,
            "severity": r.severity,
        }
        for r in non_future_records[-15:]
    ]

    prompt = (
        f"Patient question: {question}\n\n"
        "Answer the question strictly using ONLY the pre-calculated statistics and recorded "
        "entries below. Do not invent numbers, do not diagnose, and do not give treatment advice. "
        "If the question asks for a diagnosis or medication, politely state that you can only "
        "summarize recorded symptom data and suggest discussing it with a healthcare provider.\n\n"
        f"Recorded Symptom Context:\n{json.dumps(aggregated_payload, indent=2)}"
    )

    groq_answer = _call_groq_chat(prompt, max_tokens=450)
    if groq_answer:
        return AssistantResponse(
            patient_id=patient_id,
            question=question,
            answer=groq_answer,
            source="groq",
            model_used=settings.groq_model,
            records_referenced=stats.total_records,
            disclaimer=AI_DISCLAIMER,
            context_snapshot=context_snapshot,
        )

    return AssistantResponse(
        patient_id=patient_id,
        question=question,
        answer=_fallback_answer(question, stats, anomaly_result, non_future_records),
        source="fallback",
        model_used=None,
        records_referenced=stats.total_records,
        disclaimer=AI_DISCLAIMER,
        context_snapshot=context_snapshot,
    )
