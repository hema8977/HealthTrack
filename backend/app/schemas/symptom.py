"""Pydantic schemas for symptom tracking, analytics, and AI endpoints."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SymptomCreate(BaseModel):
    """Payload for creating a new symptom log entry."""

    patient_id: str = Field(..., min_length=1, max_length=100, description="Patient identifier")
    symptom_description: str = Field(
        ..., min_length=1, max_length=500, description="Description of the symptom"
    )
    severity: int = Field(..., ge=1, le=10, description="Symptom severity rating from 1 to 10")

    @field_validator("patient_id")
    @classmethod
    def validate_patient_id(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Patient ID cannot be empty or whitespace only.")
        return cleaned

    @field_validator("symptom_description")
    @classmethod
    def validate_symptom_description(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Symptom description cannot be empty or whitespace only.")
        return cleaned

    @field_validator("severity", mode="before")
    @classmethod
    def validate_severity_not_bool(cls, value: Any) -> Any:
        if isinstance(value, bool):
            raise ValueError("Severity must be an integer between 1 and 10, not a boolean.")
        return value


class SymptomResponse(BaseModel):
    """Serialized symptom log returned by the API."""

    id: int
    patient_id: str
    symptom_description: str
    severity: int
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_validator("timestamp", mode="before")
    @classmethod
    def ensure_utc_timezone(cls, value: datetime) -> datetime:
        if isinstance(value, datetime) and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value


class DailySeverityPoint(BaseModel):
    """Daily aggregated symptom severity for a single date."""

    date: str
    average_severity: float
    record_count: int


class SymptomFrequencyItem(BaseModel):
    """Frequency count for a reported symptom description."""

    symptom: str
    count: int
    average_severity: float


class SeverityDistributionItem(BaseModel):
    """Count of records for each severity level (1-10)."""

    severity: int
    count: int


class StatisticalSummary(BaseModel):
    """Python-computed statistical metrics over a patient's symptom history."""

    total_records: int
    records_last_30_days: int
    average_severity: Optional[float] = None
    highest_severity: Optional[int] = None
    lowest_severity: Optional[int] = None
    recent_average_severity: Optional[float] = None
    historical_average_severity: Optional[float] = None
    overall_trend: Literal["increasing", "decreasing", "stable", "insufficient_data"]
    trend_delta: Optional[float] = None
    most_frequent_symptoms: List[SymptomFrequencyItem]
    symptom_frequency_distribution: List[SymptomFrequencyItem]
    severity_distribution: List[SeverityDistributionItem]


class AnalyticsResponse(BaseModel):
    """Response model for 30-day symptom analytics."""

    patient_id: str
    window_days: int = 30
    total_records: int
    records_in_window: int
    daily_averages: List[DailySeverityPoint]
    statistics: StatisticalSummary


class AnomalyRecord(BaseModel):
    """Single statistically unusual observation flagged by Isolation Forest."""

    id: int
    symptom_description: str
    severity: int
    timestamp: datetime
    anomaly_score: float
    reason: str

    @field_validator("timestamp", mode="before")
    @classmethod
    def ensure_utc_timezone(cls, value: datetime) -> datetime:
        if isinstance(value, datetime) and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value


class AnomalyDetectionResult(BaseModel):
    """Output of Scikit-learn Isolation Forest anomaly detection."""

    status: Literal["completed", "insufficient_data"]
    method: str = "IsolationForest"
    observation_count: int
    minimum_required: int
    anomaly_count: int
    anomalies: List[AnomalyRecord]
    explanation: str
    disclaimer: str


class AIInsightsResponse(BaseModel):
    """Combined statistical analytics, ML anomaly detection, and Groq/fallback explanation."""

    patient_id: str
    statistics: StatisticalSummary
    anomaly_detection: AnomalyDetectionResult
    narrative_explanation: str
    suggested_questions: List[str]
    source: Literal["groq", "fallback"]
    model_used: Optional[str] = None
    disclaimer: str


class AISummaryResponse(BaseModel):
    """Concise patient-friendly summary for sharing with a healthcare provider."""

    patient_id: str
    summary: str
    highlights: List[str]
    suggested_questions: List[str]
    source: Literal["groq", "fallback"]
    model_used: Optional[str] = None
    disclaimer: str


class AssistantRequest(BaseModel):
    """Question sent by the patient to the HealthTrack AI assistant."""

    question: str = Field(..., min_length=1, max_length=1000)

    @field_validator("question")
    @classmethod
    def validate_question(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Question cannot be empty or whitespace only.")
        return cleaned


class AssistantResponse(BaseModel):
    """Response from the patient-history AI assistant."""

    patient_id: str
    question: str
    answer: str
    source: Literal["groq", "fallback"]
    model_used: Optional[str] = None
    records_referenced: int
    disclaimer: str
    context_snapshot: Dict[str, Any]


class HealthResponse(BaseModel):
    """API health check payload."""

    status: str
    database: str
    groq_configured: bool
    timestamp: datetime
