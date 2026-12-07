"""SymptomLog database model."""

from sqlalchemy import CheckConstraint, Column, DateTime, Integer, String, UniqueConstraint

from app.database.session import Base


class SymptomLog(Base):
    """Represents a single patient-reported symptom observation."""

    __tablename__ = "symptom_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(String(100), nullable=False, index=True)
    symptom_description = Column(String(500), nullable=False)
    severity = Column(Integer, nullable=False)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)

    __table_args__ = (
        UniqueConstraint("patient_id", "timestamp", name="uq_patient_timestamp"),
        CheckConstraint("severity >= 1 AND severity <= 10", name="ck_severity_range"),
    )
