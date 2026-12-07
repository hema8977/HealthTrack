"""AI/ML endpoints (Isolation Forest anomaly detection + Groq explanation & assistant)."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.analytics import compute_patient_analytics
from app.ai.anomaly_detection import detect_symptom_anomalies
from app.ai.assistant import answer_patient_question
from app.ai.groq_service import (
    AI_DISCLAIMER,
    generate_insights_narrative,
    generate_patient_summary,
)
from app.database.session import get_db
from app.schemas.symptom import (
    AIInsightsResponse,
    AISummaryResponse,
    AssistantRequest,
    AssistantResponse,
)
from app.services.symptom_service import SymptomService

router = APIRouter(prefix="/api/ai", tags=["AI & Machine Learning"])


@router.get("/insights/{patient_id}", response_model=AIInsightsResponse)
def get_ai_insights(
    patient_id: str,
    db: Session = Depends(get_db),
) -> AIInsightsResponse:
    """Combine Python statistics, Isolation Forest anomalies, and Groq/fallback explanation."""
    cleaned_id = patient_id.strip()
    service = SymptomService(db)
    records = service.list_patient_symptoms(cleaned_id)

    now_utc = datetime.now(timezone.utc)
    analytics = compute_patient_analytics(
        patient_id=cleaned_id, records=records, window_days=30, now_utc=now_utc
    )
    anomaly_result = detect_symptom_anomalies(records=records, now_utc=now_utc)
    narrative, questions, source, model_used = generate_insights_narrative(
        stats=analytics.statistics,
        anomaly_result=anomaly_result,
    )

    return AIInsightsResponse(
        patient_id=cleaned_id,
        statistics=analytics.statistics,
        anomaly_detection=anomaly_result,
        narrative_explanation=narrative,
        suggested_questions=questions,
        source=source,  # type: ignore[arg-type]
        model_used=model_used,
        disclaimer=AI_DISCLAIMER,
    )


@router.get("/summary/{patient_id}", response_model=AISummaryResponse)
def get_ai_summary(
    patient_id: str,
    db: Session = Depends(get_db),
) -> AISummaryResponse:
    """Generate a concise patient-friendly summary for healthcare provider visits."""
    cleaned_id = patient_id.strip()
    service = SymptomService(db)
    records = service.list_patient_symptoms(cleaned_id)

    now_utc = datetime.now(timezone.utc)
    analytics = compute_patient_analytics(
        patient_id=cleaned_id, records=records, window_days=30, now_utc=now_utc
    )
    anomaly_result = detect_symptom_anomalies(records=records, now_utc=now_utc)
    summary, highlights, questions, source, model_used = generate_patient_summary(
        stats=analytics.statistics,
        anomaly_result=anomaly_result,
    )

    return AISummaryResponse(
        patient_id=cleaned_id,
        summary=summary,
        highlights=highlights,
        suggested_questions=questions,
        source=source,  # type: ignore[arg-type]
        model_used=model_used,
        disclaimer=AI_DISCLAIMER,
    )


@router.post("/assistant/{patient_id}", response_model=AssistantResponse)
def query_ai_assistant(
    patient_id: str,
    payload: AssistantRequest,
    db: Session = Depends(get_db),
) -> AssistantResponse:
    """Answer patient questions grounded strictly in that patient's stored symptom logs."""
    cleaned_id = patient_id.strip()
    service = SymptomService(db)
    records = service.list_patient_symptoms(cleaned_id)
    return answer_patient_question(
        patient_id=cleaned_id,
        question=payload.question,
        records=records,
    )
