"""Repository for SymptomLog persistence and retrieval."""

from datetime import datetime, timedelta, timezone
from typing import List, Optional

from sqlalchemy import asc, desc
from sqlalchemy.orm import Session

from app.models.symptom import SymptomLog


class SymptomRepository:
    """Encapsulates SQLAlchemy ORM operations for SymptomLog."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_latest_timestamp_for_patient(self, patient_id: str) -> Optional[datetime]:
        record = (
            self.db.query(SymptomLog)
            .filter(SymptomLog.patient_id == patient_id)
            .order_by(desc(SymptomLog.timestamp))
            .first()
        )
        if record is None:
            return None
        ts = record.timestamp
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        return ts

    def create(
        self,
        patient_id: str,
        symptom_description: str,
        severity: int,
        timestamp: Optional[datetime] = None,
    ) -> SymptomLog:
        """Insert a symptom log with a guaranteed unique UTC timestamp per patient."""
        now_utc = timestamp or datetime.now(timezone.utc)
        if now_utc.tzinfo is None:
            now_utc = now_utc.replace(tzinfo=timezone.utc)

        latest_ts = self.get_latest_timestamp_for_patient(patient_id)
        if latest_ts is not None and now_utc <= latest_ts:
            now_utc = latest_ts + timedelta(microseconds=1)

        # Ensure uniqueness even if an explicit timestamp collided with an older entry
        while (
            self.db.query(SymptomLog)
            .filter(SymptomLog.patient_id == patient_id, SymptomLog.timestamp == now_utc)
            .first()
            is not None
        ):
            now_utc = now_utc + timedelta(microseconds=1)

        record = SymptomLog(
            patient_id=patient_id,
            symptom_description=symptom_description,
            severity=severity,
            timestamp=now_utc,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def get_by_patient(self, patient_id: str) -> List[SymptomLog]:
        """Return all symptom logs for a patient sorted by timestamp ascending."""
        return (
            self.db.query(SymptomLog)
            .filter(SymptomLog.patient_id == patient_id)
            .order_by(asc(SymptomLog.timestamp), asc(SymptomLog.id))
            .all()
        )

    def get_distinct_patient_ids(self) -> List[str]:
        """Return distinct patient IDs currently stored in the database."""
        rows = self.db.query(SymptomLog.patient_id).distinct().order_by(asc(SymptomLog.patient_id)).all()
        return [row[0] for row in rows]

    def has_records_for_patient(self, patient_id: str) -> bool:
        """Check whether at least one record exists for the given patient."""
        return (
            self.db.query(SymptomLog.id)
            .filter(SymptomLog.patient_id == patient_id)
            .first()
            is not None
        )
