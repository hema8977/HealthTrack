"""Symptom recording and retrieval API endpoints."""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.symptom import SymptomCreate, SymptomResponse
from app.services.symptom_service import SymptomService

router = APIRouter(prefix="/api", tags=["Symptoms"])


@router.post(
    "/symptoms",
    response_model=SymptomResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_symptom(
    payload: SymptomCreate,
    db: Session = Depends(get_db),
) -> SymptomResponse:
    """Record a new patient symptom observation with backend UTC timestamp."""
    service = SymptomService(db)
    created = service.record_symptom(payload)
    return SymptomResponse.model_validate(created)


@router.get("/symptoms/{patient_id}", response_model=List[SymptomResponse])
def get_patient_symptoms(
    patient_id: str,
    db: Session = Depends(get_db),
) -> List[SymptomResponse]:
    """Retrieve all symptom logs for a patient sorted in ascending timestamp order."""
    service = SymptomService(db)
    records = service.list_patient_symptoms(patient_id)
    return [SymptomResponse.model_validate(rec) for rec in records]


@router.get("/patients", response_model=List[str])
def list_patients(db: Session = Depends(get_db)) -> List[str]:
    """List distinct patient IDs currently stored in the database."""
    service = SymptomService(db)
    return service.list_patient_ids()
