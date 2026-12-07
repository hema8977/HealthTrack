"""Tests for health check, symptom submission, validation, retrieval, and seeding."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.seed import seed_demo_data


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"
    assert "groq_configured" in data
    assert "timestamp" in data


def test_successful_symptom_submission(client: TestClient) -> None:
    payload = {
        "patient_id": "patient-alpha",
        "symptom_description": "Persistent dry cough",
        "severity": 6,
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["patient_id"] == "patient-alpha"
    assert data["symptom_description"] == "Persistent dry cough"
    assert data["severity"] == 6
    assert isinstance(data["id"], int)
    assert "timestamp" in data


def test_reject_empty_symptom_description(client: TestClient) -> None:
    response = client.post(
        "/api/symptoms",
        json={"patient_id": "patient-alpha", "symptom_description": "", "severity": 4},
    )
    assert response.status_code == 422


def test_reject_whitespace_only_description(client: TestClient) -> None:
    response = client.post(
        "/api/symptoms",
        json={"patient_id": "patient-alpha", "symptom_description": "   \t\n  ", "severity": 4},
    )
    assert response.status_code == 422


def test_reject_severity_below_1(client: TestClient) -> None:
    response = client.post(
        "/api/symptoms",
        json={"patient_id": "patient-alpha", "symptom_description": "Fatigue", "severity": 0},
    )
    assert response.status_code == 422


def test_reject_severity_above_10(client: TestClient) -> None:
    response = client.post(
        "/api/symptoms",
        json={"patient_id": "patient-alpha", "symptom_description": "Fatigue", "severity": 11},
    )
    assert response.status_code == 422


def test_reject_missing_required_fields(client: TestClient) -> None:
    res_no_desc = client.post("/api/symptoms", json={"patient_id": "p1", "severity": 5})
    res_no_sev = client.post("/api/symptoms", json={"patient_id": "p1", "symptom_description": "Pain"})
    res_no_patient = client.post("/api/symptoms", json={"symptom_description": "Pain", "severity": 5})
    assert res_no_desc.status_code == 422
    assert res_no_sev.status_code == 422
    assert res_no_patient.status_code == 422


def test_retrieve_at_least_five_demo_records_and_idempotent_seeding(
    client: TestClient, db_session: Session
) -> None:
    demo_id = get_settings().demo_patient_id
    res = client.get(f"/api/symptoms/{demo_id}")
    assert res.status_code == 200
    records = res.json()
    assert len(records) >= 5

    # Re-running seed must not insert duplicate records
    inserted_again = seed_demo_data(db_session)
    assert inserted_again == 0
    res_after = client.get(f"/api/symptoms/{demo_id}")
    assert len(res_after.json()) == len(records)


def test_unique_timestamps_and_ascending_order(client: TestClient) -> None:
    patient_id = "rapid-patient"
    for idx in range(6):
        res = client.post(
            "/api/symptoms",
            json={
                "patient_id": patient_id,
                "symptom_description": f"Observation {idx}",
                "severity": (idx % 5) + 2,
            },
        )
        assert res.status_code == 201

    get_res = client.get(f"/api/symptoms/{patient_id}")
    assert get_res.status_code == 200
    items = get_res.json()
    assert len(items) == 6

    timestamps = [item["timestamp"] for item in items]
    assert len(set(timestamps)) == 6
    assert timestamps == sorted(timestamps)


def test_patient_specific_filtering_and_empty_history(client: TestClient) -> None:
    client.post(
        "/api/symptoms",
        json={"patient_id": "patient-one", "symptom_description": "Headache", "severity": 3},
    )
    client.post(
        "/api/symptoms",
        json={"patient_id": "patient-two", "symptom_description": "Nausea", "severity": 7},
    )

    res_one = client.get("/api/symptoms/patient-one")
    res_two = client.get("/api/symptoms/patient-two")
    res_empty = client.get("/api/symptoms/non-existent-patient")

    assert res_one.status_code == 200
    assert len(res_one.json()) == 1
    assert res_one.json()[0]["symptom_description"] == "Headache"

    assert res_two.status_code == 200
    assert len(res_two.json()) == 1
    assert res_two.json()[0]["symptom_description"] == "Nausea"

    assert res_empty.status_code == 200
    assert res_empty.json() == []
