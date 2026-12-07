"""Statistical analytics implemented with Pandas and NumPy."""

from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple

import numpy as np
import pandas as pd

from app.models.symptom import SymptomLog
from app.schemas.symptom import (
    AnalyticsResponse,
    DailySeverityPoint,
    SeverityDistributionItem,
    StatisticalSummary,
    SymptomFrequencyItem,
)


def _records_to_dataframe(records: List[SymptomLog], now_utc: datetime) -> pd.DataFrame:
    """Convert SymptomLog ORM objects to a clean Pandas DataFrame excluding future timestamps."""
    rows = []
    for rec in records:
        ts = rec.timestamp
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        if ts <= now_utc:
            rows.append(
                {
                    "id": rec.id,
                    "patient_id": rec.patient_id,
                    "symptom_description": rec.symptom_description.strip(),
                    "severity": int(rec.severity),
                    "timestamp": ts,
                }
            )

    if not rows:
        return pd.DataFrame(
            columns=["id", "patient_id", "symptom_description", "severity", "timestamp"]
        )

    df = pd.DataFrame(rows)
    df["timestamp"] = pd.to_datetime(df["timestamp"], utc=True)
    df = df.sort_values("timestamp", ascending=True).reset_index(drop=True)
    return df


def _compute_trend(df: pd.DataFrame) -> Tuple[str, Optional[float], Optional[float], Optional[float]]:
    """Compute recent vs historical severity and overall trend using NumPy.

    Returns (overall_trend, trend_delta, recent_avg, historical_avg).
    """
    n = len(df)
    if n < 2:
        avg_val = float(round(float(df["severity"].mean()), 2)) if n == 1 else None
        return ("insufficient_data", None, avg_val, None)

    severities = df["severity"].to_numpy(dtype=float)

    # Split into historical (earlier half) and recent (latter half)
    split_idx = n // 2
    historical_slice = severities[:split_idx]
    recent_slice = severities[split_idx:]

    historical_avg = round(float(np.mean(historical_slice)), 2)
    recent_avg = round(float(np.mean(recent_slice)), 2)
    delta = round(recent_avg - historical_avg, 2)

    # Linear regression slope over observation index for directional stability
    x = np.arange(n, dtype=float)
    slope = float(np.polyfit(x, severities, 1)[0])

    # Classify trend using both delta and slope thresholds
    if delta >= 0.5 or (slope >= 0.15 and delta > 0.2):
        trend = "increasing"
    elif delta <= -0.5 or (slope <= -0.15 and delta < -0.2):
        trend = "decreasing"
    else:
        trend = "stable"

    return (trend, delta, recent_avg, historical_avg)


def compute_patient_analytics(
    patient_id: str,
    records: List[SymptomLog],
    window_days: int = 30,
    now_utc: Optional[datetime] = None,
) -> AnalyticsResponse:
    """Calculate all statistical metrics and 30-day daily averages using Pandas and NumPy."""
    reference_now = now_utc or datetime.now(timezone.utc)
    if reference_now.tzinfo is None:
        reference_now = reference_now.replace(tzinfo=timezone.utc)

    df = _records_to_dataframe(records, reference_now)

    # Base empty severity distribution (levels 1..10)
    base_severity_counts = {level: 0 for level in range(1, 11)}

    if df.empty:
        empty_stats = StatisticalSummary(
            total_records=0,
            records_last_30_days=0,
            average_severity=None,
            highest_severity=None,
            lowest_severity=None,
            recent_average_severity=None,
            historical_average_severity=None,
            overall_trend="insufficient_data",
            trend_delta=None,
            most_frequent_symptoms=[],
            symptom_frequency_distribution=[],
            severity_distribution=[
                SeverityDistributionItem(severity=lvl, count=0) for lvl in range(1, 11)
            ],
        )
        return AnalyticsResponse(
            patient_id=patient_id,
            window_days=window_days,
            total_records=0,
            records_in_window=0,
            daily_averages=[],
            statistics=empty_stats,
        )

    window_start = reference_now - timedelta(days=window_days)
    df_window = df[df["timestamp"] >= pd.Timestamp(window_start)].copy()

    # Daily averages within the 30-day window (chronological order)
    daily_averages: List[DailySeverityPoint] = []
    if not df_window.empty:
        df_window["date_str"] = df_window["timestamp"].dt.strftime("%Y-%m-%d")
        grouped_daily = (
            df_window.groupby("date_str", sort=True)["severity"]
            .agg(["mean", "count"])
            .reset_index()
            .sort_values("date_str", ascending=True)
        )
        for _, row in grouped_daily.iterrows():
            daily_averages.append(
                DailySeverityPoint(
                    date=str(row["date_str"]),
                    average_severity=round(float(row["mean"]), 2),
                    record_count=int(row["count"]),
                )
            )

    # Overall statistics across all valid (non-future) records for the patient
    severities_np = df["severity"].to_numpy(dtype=float)
    average_severity = round(float(np.mean(severities_np)), 2)
    highest_severity = int(np.max(severities_np))
    lowest_severity = int(np.min(severities_np))

    overall_trend, trend_delta, recent_avg, historical_avg = _compute_trend(df)

    # Symptom frequency distribution (case-normalized grouping while preserving canonical label)
    df["symptom_key"] = df["symptom_description"].str.lower().str.strip()
    freq_grouped = (
        df.groupby("symptom_key")
        .agg(
            symptom=("symptom_description", "first"),
            count=("id", "count"),
            avg_sev=("severity", "mean"),
        )
        .reset_index()
        .sort_values(by=["count", "avg_sev"], ascending=[False, False])
    )

    frequency_items = [
        SymptomFrequencyItem(
            symptom=str(row["symptom"]),
            count=int(row["count"]),
            average_severity=round(float(row["avg_sev"]), 2),
        )
        for _, row in freq_grouped.iterrows()
    ]

    # Most frequent symptoms (top 5)
    most_frequent = frequency_items[:5]

    # Severity distribution 1..10
    value_counts = df["severity"].value_counts().to_dict()
    for lvl, cnt in value_counts.items():
        if int(lvl) in base_severity_counts:
            base_severity_counts[int(lvl)] = int(cnt)

    severity_distribution = [
        SeverityDistributionItem(severity=lvl, count=base_severity_counts[lvl])
        for lvl in range(1, 11)
    ]

    stats = StatisticalSummary(
        total_records=int(len(df)),
        records_last_30_days=int(len(df_window)),
        average_severity=average_severity,
        highest_severity=highest_severity,
        lowest_severity=lowest_severity,
        recent_average_severity=recent_avg,
        historical_average_severity=historical_avg,
        overall_trend=overall_trend,
        trend_delta=trend_delta,
        most_frequent_symptoms=most_frequent,
        symptom_frequency_distribution=frequency_items,
        severity_distribution=severity_distribution,
    )

    return AnalyticsResponse(
        patient_id=patient_id,
        window_days=window_days,
        total_records=int(len(df)),
        records_in_window=int(len(df_window)),
        daily_averages=daily_averages,
        statistics=stats,
    )
