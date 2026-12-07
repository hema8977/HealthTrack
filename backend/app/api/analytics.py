"""Statistical analytics API endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.analytics import compute_patient_analytics
from app.database.session import get_db
from app.schemas.symptom import AnalyticsResponse
from app.services.symptom_service import SymptomService

router = APIRouter(prefix="/api", tags=["Analytics"])


@router.get("/analytics/{patient_id}", response_model=AnalyticsResponse)
def get_patient_analytics(
    patient_id: str,
    db: Session = Depends(get_db),
) -> AnalyticsResponse:
    """Return 30-day daily severity averages and Pandas/NumPy statistics."""
    service = SymptomService(db)
    records = service.list_patient_symptoms(patient_id)
    return compute_patient_analytics(patient_id=patient_id.strip(), records=records, window_days=30)
