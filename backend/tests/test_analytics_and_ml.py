"""Tests for 30-day analytics, Pandas/NumPy statistics, and Isolation Forest anomaly detection."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.ai.analytics import compute_patient_analytics
from app.ai.anomaly_detection import detect_symptom_anomalies
from app.models.symptom import SymptomLog


def test_thirty_day_analytics_excludes_future_and_orders_chronologically(
    client: TestClient, db_session: Session
) -> None:
    patient_id = "analytics-patient"
    now = datetime.now(timezone.utc).replace(microsecond=0)

    # Past 10 days, 5 days (2 logs on same day), and 1 future record + 1 older than 30 days
    entries = [
        SymptomLog(
            patient_id=patient_id,
            symptom_description="Old symptom",
            severity=2,
            timestamp=now - timedelta(days=45),
        ),
        SymptomLog(
            patient_id=patient_id,
            symptom_description="Headache",
            severity=4,
            timestamp=now - timedelta(days=10),
        ),
        SymptomLog(
            patient_id=patient_id,
            symptom_description="Headache",
            severity=6,
            timestamp=now - timedelta(days=5, hours=3),
        ),
        SymptomLog(
            patient_id=patient_id,
            symptom_description="Fatigue",
            severity=8,
            timestamp=now - timedelta(days=5, hours=1),
        ),
        SymptomLog(
            patient_id=patient_id,
            symptom_description="Future invalid log",
            severity=10,
            timestamp=now + timedelta(days=3),
        ),
    ]
    db_session.add_all(entries)
    db_session.commit()

    res = client.get(f"/api/analytics/{patient_id}")
    assert res.status_code == 200
    data = res.json()

    # Future record must be excluded completely (4 valid records, 3 in 30-day window)
    assert data["total_records"] == 4
    assert data["records_in_window"] == 3

    daily = data["daily_averages"]
    assert len(daily) == 2
    dates = [point["date"] for point in daily]
    assert dates == sorted(dates)
    assert daily[0]["average_severity"] == 4.0
    assert daily[0]["record_count"] == 1
    assert daily[1]["average_severity"] == 7.0  # (6 + 8) / 2
    assert daily[1]["record_count"] == 2


def test_analytics_empty_patient(client: TestClient) -> None:
    res = client.get("/api/analytics/empty-analytics-user")
    assert res.status_code == 200
    data = res.json()
    assert data["total_records"] == 0
    assert data["records_in_window"] == 0
    assert data["daily_averages"] == []
    assert data["statistics"]["overall_trend"] == "insufficient_data"
    assert data["statistics"]["average_severity"] is None


def test_statistical_calculations_increasing_trend(db_session: Session) -> None:
    patient_id = "stats-patient"
    now = datetime.now(timezone.utc).replace(microsecond=0)
    severities = [2, 2, 3, 6, 7, 8]
    symptoms = ["Cough", "Cough", "Fatigue", "Headache", "Headache", "Headache"]

    for i, (sev, desc) in enumerate(zip(severities, symptoms)):
        db_session.add(
            SymptomLog(
                patient_id=patient_id,
                symptom_description=desc,
                severity=sev,
                timestamp=now - timedelta(days=12 - i * 2),
            )
        )
    db_session.commit()

    records = db_session.query(SymptomLog).filter(SymptomLog.patient_id == patient_id).all()
    result = compute_patient_analytics(patient_id, records, now_utc=now)
    stats = result.statistics

    assert stats.total_records == 6
    assert stats.average_severity == round(sum(severities) / len(severities), 2)
    assert stats.highest_severity == 8
    assert stats.lowest_severity == 2
    assert stats.historical_average_severity == round((2 + 2 + 3) / 3, 2)
    assert stats.recent_average_severity == round((6 + 7 + 8) / 3, 2)
    assert stats.overall_trend == "increasing"
    assert stats.most_frequent_symptoms[0].symptom == "Headache"
    assert stats.most_frequent_symptoms[0].count == 3


def test_anomaly_detection_sufficient_data(db_session: Session) -> None:
    patient_id = "ml-patient"
    now = datetime.now(timezone.utc).replace(microsecond=0)
    # 8 stable baseline observations around 2-3, plus 1 clear outlier at 10
    severities = [2, 3, 2, 3, 2, 3, 2, 3, 10]
    for i, sev in enumerate(severities):
        db_session.add(
            SymptomLog(
                patient_id=patient_id,
                symptom_description="Severe spike" if sev == 10 else "Mild symptom",
                severity=sev,
                timestamp=now - timedelta(days=10 - i),
            )
        )
    db_session.commit()

    records = db_session.query(SymptomLog).filter(SymptomLog.patient_id == patient_id).all()
    res1 = detect_symptom_anomalies(records, now_utc=now)
    res2 = detect_symptom_anomalies(records, now_utc=now)

    assert res1.status == "completed"
    assert res1.observation_count == 9
    assert res1.anomaly_count >= 1
    assert any(a.severity == 10 for a in res1.anomalies)
    # Reproducibility check (fixed random_state)
    assert [a.id for a in res1.anomalies] == [a.id for a in res2.anomalies]
    assert "not medical diagnoses" in res1.disclaimer.lower()


def test_anomaly_detection_insufficient_data(db_session: Session) -> None:
    patient_id = "ml-insufficient"
    now = datetime.now(timezone.utc).replace(microsecond=0)
    for i in range(3):
        db_session.add(
            SymptomLog(
                patient_id=patient_id,
                symptom_description="Mild fatigue",
                severity=3 + i,
                timestamp=now - timedelta(days=5 - i),
            )
        )
    db_session.commit()

    records = db_session.query(SymptomLog).filter(SymptomLog.patient_id == patient_id).all()
    result = detect_symptom_anomalies(records, now_utc=now)

    assert result.status == "insufficient_data"
    assert result.observation_count == 3
    assert result.anomaly_count == 0
    assert result.anomalies == []
