"""Tests for Groq AI integration, mocked API failures, fallback behavior, and assistant."""

from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.core.config import get_settings


def test_ai_insights_fallback_when_groq_unavailable(client: TestClient) -> None:
    demo_id = get_settings().demo_patient_id

    with patch("app.ai.groq_service._call_groq_chat", return_value=None):
        res = client.get(f"/api/ai/insights/{demo_id}")

    assert res.status_code == 200
    data = res.json()
    assert data["source"] == "fallback"
    assert data["model_used"] is None
    assert data["statistics"]["total_records"] >= 5
    assert data["anomaly_detection"]["status"] == "completed"
    assert len(data["narrative_explanation"]) > 20
    assert len(data["suggested_questions"]) >= 1
    assert "not provide medical diagnoses" in data["disclaimer"].lower()


def test_groq_api_failure_graceful_fallback(client: TestClient, monkeypatch) -> None:
    demo_id = get_settings().demo_patient_id
    monkeypatch.setenv("GROQ_API_KEY", "gsk_fake_test_key_12345")
    get_settings.cache_clear()

    try:
        with patch("app.ai.groq_service.Groq") as mock_groq_cls:
            mock_instance = MagicMock()
            mock_instance.chat.completions.create.side_effect = RuntimeError("Simulated Groq timeout")
            mock_groq_cls.return_value = mock_instance

            res_insights = client.get(f"/api/ai/insights/{demo_id}")
            res_summary = client.get(f"/api/ai/summary/{demo_id}")
            res_assistant = client.post(
                f"/api/ai/assistant/{demo_id}",
                json={"question": "What symptoms have I reported most frequently?"},
            )

        assert res_insights.status_code == 200
        assert res_insights.json()["source"] == "fallback"

        assert res_summary.status_code == 200
        assert res_summary.json()["source"] == "fallback"

        assert res_assistant.status_code == 200
        assert res_assistant.json()["source"] == "fallback"
        assert "most frequently" in res_assistant.json()["answer"].lower()
    finally:
        get_settings.cache_clear()


def test_groq_success_and_no_patient_id_leaked(client: TestClient, monkeypatch) -> None:
    demo_id = get_settings().demo_patient_id
    monkeypatch.setenv("GROQ_API_KEY", "gsk_fake_test_key_12345")
    monkeypatch.setenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    get_settings.cache_clear()

    captured_prompts = []

    def fake_create(**kwargs):
        captured_prompts.append(str(kwargs["messages"]))
        choice = MagicMock()
        choice.message.content = (
            '{"narrative": "Your logged symptoms have remained mostly mild with one spike.", '
            '"questions": ["Could stress explain the headache pattern?"]}'
        )
        response = MagicMock()
        response.choices = [choice]
        return response

    try:
        with patch("app.ai.groq_service.Groq") as mock_groq_cls:
            mock_instance = MagicMock()
            mock_instance.chat.completions.create.side_effect = fake_create
            mock_groq_cls.return_value = mock_instance

            res = client.get(f"/api/ai/insights/{demo_id}")

        assert res.status_code == 200
        data = res.json()
        assert data["source"] == "groq"
        assert data["model_used"] == "llama-3.3-70b-versatile"
        assert "mostly mild" in data["narrative_explanation"]
        # Privacy guard: patient_id must NOT be transmitted in Groq prompt
        assert captured_prompts
        assert demo_id not in captured_prompts[0]
    finally:
        get_settings.cache_clear()


def test_assistant_empty_question_rejected_and_empty_patient_handled(client: TestClient) -> None:
    demo_id = get_settings().demo_patient_id

    bad_res = client.post(f"/api/ai/assistant/{demo_id}", json={"question": "   "})
    assert bad_res.status_code == 422

    empty_res = client.post(
        "/api/ai/assistant/no-records-patient",
        json={"question": "Summarize my last 30 days."},
    )
    assert empty_res.status_code == 200
    data = empty_res.json()
    assert data["records_referenced"] == 0
    assert data["source"] == "fallback"
    assert "no symptom logs" in data["answer"].lower()
