"""Idempotent seed script for demo patient symptom records."""

from datetime import datetime, timedelta, timezone
from typing import List, Tuple

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.symptom import SymptomLog
from app.repositories.symptom_repository import SymptomRepository

DEMO_SAMPLE_RECORDS: List[Tuple[int, int, str, int]] = [
    # (days_ago, hour_utc, symptom_description, severity)
    (21, 9, "Mild tension headache", 3),
    (19, 14, "Afternoon fatigue", 4),
    (17, 8, "Seasonal nasal congestion", 3),
    (15, 11, "Mild tension headache", 4),
    (13, 18, "Lower back stiffness", 5),
    (11, 10, "Afternoon fatigue", 4),
    (9, 16, "Severe migraine with light sensitivity", 9),
    (7, 9, "Mild tension headache", 3),
    (5, 13, "Seasonal nasal congestion", 3),
    (3, 15, "Lower back stiffness", 4),
    (1, 10, "Mild tension headache", 2),
]


def seed_demo_data(db: Session) -> int:
    """Insert fictional demo patient records once if not already present.

    Returns the number of inserted records.
    """
    settings = get_settings()
    repo = SymptomRepository(db)

    if repo.has_records_for_patient(settings.demo_patient_id):
        return 0

    now_utc = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    inserted = 0

    for days_ago, hour_utc, description, severity in DEMO_SAMPLE_RECORDS:
        record_time = (now_utc - timedelta(days=days_ago)).replace(hour=hour_utc)
        db.add(
            SymptomLog(
                patient_id=settings.demo_patient_id,
                symptom_description=description,
                severity=severity,
                timestamp=record_time,
            )
        )
        inserted += 1

    db.commit()
    return inserted
