"""Machine Learning anomaly detection using Scikit-learn Isolation Forest."""

from datetime import datetime, timezone
from typing import List, Optional

import numpy as np
from sklearn.ensemble import IsolationForest

from app.models.symptom import SymptomLog
from app.schemas.symptom import AnomalyDetectionResult, AnomalyRecord

MIN_OBSERVATIONS_FOR_ANOMALY_DETECTION = 5
ANOMALY_DISCLAIMER = (
    "Statistical anomalies reflect unusual severity values relative to this patient's own "
    "recorded history. They are not medical diagnoses, risk scores, or emergency alerts."
)


def detect_symptom_anomalies(
    records: List[SymptomLog],
    now_utc: Optional[datetime] = None,
    min_observations: int = MIN_OBSERVATIONS_FOR_ANOMALY_DETECTION,
) -> AnomalyDetectionResult:
    """Identify statistically unusual severity observations using Isolation Forest.

    Only real patient observations (non-future) are used; no synthetic data is generated.
    """
    reference_now = now_utc or datetime.now(timezone.utc)
    if reference_now.tzinfo is None:
        reference_now = reference_now.replace(tzinfo=timezone.utc)

    valid_records: List[SymptomLog] = []
    for rec in records:
        ts = rec.timestamp
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        if ts <= reference_now:
            valid_records.append(rec)

    valid_records.sort(
        key=lambda r: r.timestamp.replace(tzinfo=timezone.utc)
        if r.timestamp.tzinfo is None
        else r.timestamp
    )

    n = len(valid_records)
    if n < min_observations:
        return AnomalyDetectionResult(
            status="insufficient_data",
            method="IsolationForest",
            observation_count=n,
            minimum_required=min_observations,
            anomaly_count=0,
            anomalies=[],
            explanation=(
                f"At least {min_observations} symptom records are required to run "
                f"Isolation Forest anomaly detection (currently {n} recorded)."
            ),
            disclaimer=ANOMALY_DISCLAIMER,
        )

    severities = np.array([float(r.severity) for r in valid_records], dtype=float)
    mean_sev = float(np.mean(severities))
    std_sev = float(np.std(severities))

    # If all observations have identical severity, there are no statistical outliers.
    if std_sev == 0.0:
        return AnomalyDetectionResult(
            status="completed",
            method="IsolationForest",
            observation_count=n,
            minimum_required=min_observations,
            anomaly_count=0,
            anomalies=[],
            explanation=(
                f"Analyzed {n} observations. All recorded severities are identical "
                f"({int(severities[0])}/10), so no statistical outliers were detected."
            ),
            disclaimer=ANOMALY_DISCLAIMER,
        )

    # Use severity and absolute deviation from the patient's mean as features.
    abs_deviation = np.abs(severities - mean_sev)
    features = np.column_stack([severities, abs_deviation])

    model = IsolationForest(
        contamination="auto",
        random_state=42,
        n_estimators=100,
    )
    predictions = model.fit_predict(features)
    decision_scores = model.decision_function(features)

    anomalies: List[AnomalyRecord] = []
    for idx, pred in enumerate(predictions):
        if int(pred) == -1:
            rec = valid_records[idx]
            sev = int(rec.severity)
            direction = "above" if sev >= mean_sev else "below"
            anomalies.append(
                AnomalyRecord(
                    id=rec.id,
                    symptom_description=rec.symptom_description,
                    severity=sev,
                    timestamp=rec.timestamp,
                    anomaly_score=round(float(decision_scores[idx]), 4),
                    reason=(
                        f"Severity {sev}/10 is statistically unusual ({direction} the "
                        f"patient's average of {mean_sev:.2f}/10)."
                    ),
                )
            )

    if anomalies:
        explanation = (
            f"Isolation Forest analyzed {n} observations and flagged {len(anomalies)} "
            f"statistically unusual severity record(s) compared to this patient's baseline "
            f"(mean severity {mean_sev:.2f}/10)."
        )
    else:
        explanation = (
            f"Isolation Forest analyzed {n} observations (mean severity {mean_sev:.2f}/10) "
            f"and found no statistically unusual severity spikes or drops."
        )

    return AnomalyDetectionResult(
        status="completed",
        method="IsolationForest",
        observation_count=n,
        minimum_required=min_observations,
        anomaly_count=len(anomalies),
        anomalies=anomalies,
        explanation=explanation,
        disclaimer=ANOMALY_DISCLAIMER,
    )
