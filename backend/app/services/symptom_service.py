"""Service layer for symptom tracking operations."""

from typing import List

from sqlalchemy.orm import Session

from app.models.symptom import SymptomLog
from app.repositories.symptom_repository import SymptomRepository
from app.schemas.symptom import SymptomCreate


class SymptomService:
    """Handles symptom validation and orchestration."""

    def __init__(self, db: Session) -> None:
        self.repository = SymptomRepository(db)

    def record_symptom(self, payload: SymptomCreate) -> SymptomLog:
        """Persist a new symptom observation with backend-generated UTC timestamp."""
        return self.repository.create(
            patient_id=payload.patient_id,
            symptom_description=payload.symptom_description,
            severity=payload.severity,
        )

    def list_patient_symptoms(self, patient_id: str) -> List[SymptomLog]:
        """Fetch all symptom logs for a patient in ascending chronological order."""
        cleaned_id = patient_id.strip()
        if not cleaned_id:
            return []
        return self.repository.get_by_patient(cleaned_id)

    def list_patient_ids(self) -> List[str]:
        """List available patient IDs for selector convenience."""
        return self.repository.get_distinct_patient_ids()
