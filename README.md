# HealthTrack — AI-Powered Patient Symptom Tracking & Analytics Platform

HealthTrack is a full-stack web application that enables patients to log daily symptoms, track severity ratings over time, inspect 30-day statistical health trends, detect statistically unusual symptom spikes with machine learning, and generate understandable summaries to share with healthcare providers.

> **Medical Disclaimer:** HealthTrack is an educational and demonstration project only. It is **not** a medical device, is not clinically validated, and does not provide medical diagnoses, prescriptions, or treatment instructions. Always consult a qualified healthcare professional for medical advice.

---

## 1. Problem Statement

Patients frequently struggle to recall exact symptom patterns, severity fluctuations, and timelines between clinical appointments. Unstructured notes make it difficult for both patients and healthcare providers to identify recurring triggers, track whether symptoms are improving or worsening, or spot unusual severity spikes.

## 2. Objectives

- Provide a simple, responsive interface for recording timestamped symptoms with 1–10 severity ratings.
- Persist patient symptom logs reliably in a relational SQLite database with strict backend validation.
- Compute accurate, deterministic 30-day symptom analytics using Python (`pandas` and `numpy`).
- Detect statistically unusual severity observations using `scikit-learn` `IsolationForest` without fabricated training data.
- Generate clear, non-diagnostic natural-language explanations and healthcare provider visit questions using the Groq API, with a full local Python fallback when no API key is configured.

## 3. Features

- **Symptom Recording & Validation:** Submit patient ID, symptom description, and severity (1–10 slider) with backend-generated UTC timestamps, unique timestamps per patient, and rejection of empty/whitespace descriptions or out-of-range severities.
- **Chronological Symptom History:** Displays patient-filtered records sorted in ascending timestamp order (oldest at top, newest at bottom) with visual severity indicators.
- **30-Day Analytics Dashboard:** Interactive Recharts visualizations powered by live backend calculations:
  - Daily average severity line chart (last 30 days, excluding future entries)
  - Symptom frequency horizontal bar chart
  - Severity distribution chart (levels 1–10)
- **Three-Layer Intelligence Pipeline:**
  1. **Python Statistical Analytics (`pandas` / `numpy`)** — average, min, max, recent vs. historical severity, overall trend (`increasing`, `decreasing`, `stable`), and frequency distributions.
  2. **ML Anomaly Detection (`scikit-learn` `IsolationForest`)** — reproducible statistical outlier detection (`random_state=42`, minimum 5 observations) with graceful insufficient-data handling.
  3. **Groq LLM Explanation & Assistant** — concise patient summaries, plain-language trend explanations, suggested doctor visit questions, and a grounded Q&A assistant, with automatic Python fallback if Groq is unavailable.

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts, Axios, Lucide React |
| **Backend** | Python 3.12, FastAPI, Pydantic v2, Pydantic Settings, SQLAlchemy 2.0, Uvicorn |
| **Database** | SQLite |
| **AI / ML / Analytics** | Pandas, NumPy, Scikit-learn (`IsolationForest`), Official `groq` Python SDK |
| **Testing & Tooling** | Pytest, FastAPI `TestClient`, HTTPX, Swagger UI (`/docs`), Git |

## 5. Architecture Explanation

HealthTrack separates presentation, API routing, persistence, statistical computation, machine learning, and LLM explanation into distinct layers:

1. **React + Vite Frontend (`frontend/src/`):** Communicates with the backend via Axios (`/api/*`, proxied to `http://127.0.0.1:8000` in development). All charts and AI cards reflect live backend responses.
2. **FastAPI API Layer (`backend/app/api/`):** Exposes REST endpoints for health checks, symptom management, 30-day analytics, and AI endpoints.
3. **Service & Repository Layer (`backend/app/services/`, `backend/app/repositories/`):** Enforces UTC timestamp uniqueness per patient and isolates SQLAlchemy ORM queries.
4. **Intelligence Layer (`backend/app/ai/`):**
   - `analytics.py` computes all numerical metrics deterministically in Python.
   - `anomaly_detection.py` runs `IsolationForest` strictly on the active patient's non-future records.
   - `groq_service.py` & `assistant.py` send **only minimal anonymized statistical aggregates** (never `patient_id` or PII) to Groq, and fall back gracefully to Python-generated explanations whenever `GROQ_API_KEY` is missing or an API call fails.

## 6. Project Folder Structure

```text
HealthTrack/
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   ├── __init__.py
│   │   │   ├── analytics.py
│   │   │   ├── anomaly_detection.py
│   │   │   ├── assistant.py
│   │   │   └── groq_service.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── ai.py
│   │   │   ├── analytics.py
│   │   │   ├── health.py
│   │   │   └── symptoms.py
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   └── config.py
│   │   ├── database/
│   │   │   ├── __init__.py
│   │   │   ├── seed.py
│   │   │   └── session.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── symptom.py
│   │   ├── repositories/
│   │   │   ├── __init__.py
│   │   │   └── symptom_repository.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── symptom.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   └── symptom_service.py
│   │   ├── __init__.py
│   │   └── main.py
│   ├── tests/
│   │   ├── __init__.py
│   │   ├── conftest.py
│   │   ├── test_ai_endpoints.py
│   │   ├── test_analytics_and_ml.py
│   │   └── test_symptoms_api.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ai/
│   │   │   │   ├── AiAssistantPanel.jsx
│   │   │   │   └── AiInsightsPanel.jsx
│   │   │   ├── analytics/
│   │   │   │   └── AnalyticsCharts.jsx
│   │   │   ├── dashboard/
│   │   │   │   └── OverviewCards.jsx
│   │   │   ├── layout/
│   │   │   │   └── Navbar.jsx
│   │   │   └── symptoms/
│   │   │       ├── SymptomForm.jsx
│   │   │       └── SymptomHistoryTable.jsx
│   │   ├── hooks/
│   │   │   └── useHealthTrackData.js
│   │   ├── pages/
│   │   │   ├── HealthTrackSite.jsx
│   │   │   └── LoginPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   └── formatters.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

## 7. Database Schema

SQLite table: `symptom_logs` (`backend/app/models/symptom.py`)

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INTEGER` | Primary Key, Autoincrement | Unique record ID |
| `patient_id` | `VARCHAR(100)` | `NOT NULL`, Indexed | Patient identifier |
| `symptom_description` | `VARCHAR(500)` | `NOT NULL` | Non-empty symptom text |
| `severity` | `INTEGER` | `NOT NULL`, `CHECK (severity >= 1 AND severity <= 10)` | Severity rating (1–10) |
| `timestamp` | `DATETIME` | `NOT NULL`, Indexed, `UNIQUE(patient_id, timestamp)` | Backend-generated UTC timestamp |

## 8. API Endpoint Documentation

Interactive Swagger UI is available at `http://127.0.0.1:8000/docs` when the backend is running.

### `GET /api/health`
Returns API status, SQLite connectivity, Groq configuration status, and UTC timestamp.
```json
{
  "status": "healthy",
  "database": "connected",
  "groq_configured": false,
  "timestamp": "2026-12-07T09:07:15.646184Z"
}
```

### `POST /api/symptoms`
Records a new symptom log (returns HTTP `201 Created`).
- **Request:**
```json
{
  "patient_id": "demo-patient-001",
  "symptom_description": "Mild evening headache",
  "severity": 4
}
```
- **Response (`201`):**
```json
{
  "id": 12,
  "patient_id": "demo-patient-001",
  "symptom_description": "Mild evening headache",
  "severity": 4,
  "timestamp": "2026-12-07T09:10:00.123456Z"
}
```

### `GET /api/symptoms/{patient_id}`
Returns all symptom records for `patient_id` sorted in ascending timestamp order (returns `[]` if none exist).

### `GET /api/patients`
Returns distinct `patient_id` values present in the database.

### `GET /api/analytics/{patient_id}`
Returns chronological 30-day daily severity averages, record counts, and Python-computed statistical metrics (excluding any future-dated records).

### `GET /api/ai/insights/{patient_id}`
Returns combined Python statistics, `IsolationForest` anomaly detection results, Groq (or fallback) narrative explanation, suggested provider questions, and `source` (`"groq"` or `"fallback"`).

### `GET /api/ai/summary/{patient_id}`
Returns a concise patient-friendly activity summary formatted for sharing with a healthcare provider.

### `POST /api/ai/assistant/{patient_id}`
Answers patient questions strictly using that patient's stored logs and calculated statistics.
- **Request:**
```json
{
  "question": "What symptoms have I reported most frequently?"
}
```

## 9. Installation & Setup (Windows PowerShell)

### Prerequisites
- Python 3.10+ (verified with Python 3.12.5)
- Node.js 18+ and npm (verified with Node v22.16.0 / npm 10.9.2)

### Environment Variables Setup
Copy `.env.example` to `.env` in the project root:
```powershell
Copy-Item .env.example .env
```

`.env.example` variables:
- `DATABASE_URL`: SQLite connection string (defaults to `sqlite:///./healthtrack.db` inside `backend/`)
- `CORS_ORIGINS`: Allowed frontend origins (`http://localhost:5173,http://127.0.0.1:5173`)
- `GROQ_API_KEY`: Optional Groq API key (the full application works without it using Python fallback)
- `GROQ_MODEL`: Groq model name (default: `llama-3.3-70b-versatile`)
- `GROQ_TIMEOUT_SECONDS`: API timeout in seconds (default: `15`)
- `VITE_API_BASE_URL`: Optional frontend API base URL override

### Groq API Configuration (Optional)
1. Obtain an API key from [Groq Console](https://console.groq.com/).
2. Set `GROQ_API_KEY=gsk_...` in `.env`.
3. Never commit `.env` to Git (`.env` is excluded in `.gitignore`).
4. Restart the backend; `/api/health` will report `"groq_configured": true`. If omitted or invalid, HealthTrack automatically serves Python-generated explanations with `"source": "fallback"`.

### Backend Installation & Startup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend Installation & Startup
In a second PowerShell terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## 10. Sample Demo Patient Details

On first startup, `backend/app/database/seed.py` idempotently seeds **11 fictional symptom records** for patient ID `demo-patient-001` spanning the past 21 days (with unique UTC timestamps and a severity-9 migraine spike so both 30-day charts and Isolation Forest anomaly detection demonstrate real behavior immediately). Restarting the backend does not insert duplicate demo records.

## 11. Testing Instructions & Actual Test Results

Run the automated backend test suite using an isolated temporary SQLite database and mocked Groq API calls:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

**Observed test execution output:**
```text
============================= test session starts =============================
platform win32 -- Python 3.12.5, pytest-8.3.4, pluggy-1.7.0
collected 19 items

tests/test_ai_endpoints.py::test_ai_insights_fallback_when_groq_unavailable PASSED [  5%]
tests/test_ai_endpoints.py::test_groq_api_failure_graceful_fallback PASSED [ 10%]
tests/test_ai_endpoints.py::test_groq_success_and_no_patient_id_leaked PASSED [ 15%]
tests/test_ai_endpoints.py::test_assistant_empty_question_rejected_and_empty_patient_handled PASSED [ 21%]
tests/test_analytics_and_ml.py::test_thirty_day_analytics_excludes_future_and_orders_chronologically PASSED [ 26%]
tests/test_analytics_and_ml.py::test_analytics_empty_patient PASSED      [ 31%]
tests/test_analytics_and_ml.py::test_statistical_calculations_increasing_trend PASSED [ 36%]
tests/test_analytics_and_ml.py::test_anomaly_detection_sufficient_data PASSED [ 42%]
tests/test_analytics_and_ml.py::test_anomaly_detection_insufficient_data PASSED [ 47%]
tests/test_symptoms_api.py::test_health_endpoint PASSED                  [ 52%]
tests/test_symptoms_api.py::test_successful_symptom_submission PASSED    [ 57%]
tests/test_symptoms_api.py::test_reject_empty_symptom_description PASSED [ 63%]
tests/test_symptoms_api.py::test_reject_whitespace_only_description PASSED [ 68%]
tests/test_symptoms_api.py::test_reject_severity_below_1 PASSED          [ 73%]
tests/test_symptoms_api.py::test_reject_severity_above_10 PASSED         [ 78%]
tests/test_symptoms_api.py::test_reject_missing_required_fields PASSED   [ 84%]
tests/test_symptoms_api.py::test_retrieve_at_least_five_demo_records_and_idempotent_seeding PASSED [ 89%]
tests/test_symptoms_api.py::test_unique_timestamps_and_ascending_order PASSED [ 94%]
tests/test_symptoms_api.py::test_patient_specific_filtering_and_empty_history PASSED [100%]

======================== 19 passed, 1 warning in 5.68s ========================
```

Frontend production build check (`cd frontend; npm run build`) also completed cleanly (`vite build`, 2063 modules transformed).

## 12. Screenshots (Placeholders)

- `[Screenshot Placeholder 1: HealthTrack Dashboard Overview & KPI Cards]`
- `[Screenshot Placeholder 2: Symptom Recording Form & Chronological History Table]`
- `[Screenshot Placeholder 3: 30-Day Recharts Severity Trend & Frequency Charts]`
- `[Screenshot Placeholder 4: Isolation Forest Anomaly Detection & AI Assistant]`

## 13. Limitations and Future Enhancements

- **No Authentication:** Selecting or entering a `patient_id` filters demonstration records only and is **not** user authentication or access control.
- **Educational Scope:** Not clinically validated; not intended for medical diagnosis or emergency triage.
- **Future Enhancements:** User authentication (JWT/OAuth), PDF/CSV export for clinician visits, medication/trigger correlation tags, and multi-symptom structured taxonomies.

---

## AI Usage and Development Transparency

### Distinction: AI-Assisted Coding vs. In-Application AI
- **AI-assisted development** refers to the coding assistant used during software construction, debugging, and documentation.
- **In-application AI/ML** refers to the runtime data science, machine learning, and LLM components executed by the HealthTrack backend when serving users.

### AI-Assisted Development
- **Antigravity AI** was used to assist with full-stack scaffolding, backend/frontend code generation, Pytest suite authoring, dependency troubleshooting, and documentation drafting.

### AI Used Inside the Application
- **Pandas & NumPy (`backend/app/ai/analytics.py`):** Performs all numerical calculations (averages, min/max, recent vs. historical comparisons, trend slopes, and 30-day daily aggregations) deterministically in Python.
- **Scikit-learn `IsolationForest` (`backend/app/ai/anomaly_detection.py`):** Evaluates real patient severity observations (`random_state=42`, minimum 5 observations) to flag statistical outliers without fabricated training data.
- **Groq API (`backend/app/ai/groq_service.py` and `backend/app/ai/assistant.py`):** Uses the official `groq` Python SDK to turn pre-calculated Python statistics into plain-language summaries, provider questions, and Q&A responses, with deterministic Python fallback when no API key is present or on API failure.

### Testing Tools Used
- **Pytest, FastAPI `TestClient`, and HTTPX** for the 19 automated API, analytics, ML, and mocked-Groq fallback tests.
- **Live Uvicorn & Vite Dev Server HTTPX Probes** verifying database persistence across restarts and `/api` proxy communication.
- **Vite Production Build (`vite build`)** verifying frontend bundling.
- **Git** for repository initialization and commit history.

### Developer Contribution
- Architecture design, module organization, validation rules, error handling, test execution, live persistence verification, and configuration were reviewed, integrated, and verified end-to-end against actual runtime outputs. Note that live external Groq API calls were mocked in automated tests because no live `GROQ_API_KEY` was provisioned in the local environment.
