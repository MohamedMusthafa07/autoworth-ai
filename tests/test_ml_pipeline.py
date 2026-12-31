"""ML Pipeline tests verifying data hygiene, leakage prevention, mandatory models, and inference."""

from __future__ import annotations

import json
import joblib
import pandas as pd

from ml.config import (
    ARTIFACTS_DIR,
    CORE_CATEGORICAL_FEATURES,
    CORE_NUMERIC_FEATURES,
    CORE_PROCESSED,
    CORE_TEST_RAW,
    CORE_TRAIN_RAW,
    EDA_REPORT,
    METRICS_REPORT,
    V4_PROCESSED,
    V4_RAW,
)


def test_raw_and_processed_separation():
    assert CORE_TRAIN_RAW.exists() and CORE_TEST_RAW.exists() and V4_RAW.exists()
    assert CORE_PROCESSED.exists() and V4_PROCESSED.exists()
    raw_core_count = len(pd.read_csv(CORE_TRAIN_RAW)) + len(pd.read_csv(CORE_TEST_RAW))
    clean_core = pd.read_csv(CORE_PROCESSED)
    assert raw_core_count == 15411
    assert 14000 <= len(clean_core) <= raw_core_count
    assert clean_core["selling_price"].isna().sum() == 0
    assert (clean_core["selling_price"] >= 20000).all()
    assert clean_core.duplicated().sum() == 0


def test_mandatory_models_and_metrics_exist():
    assert METRICS_REPORT.exists()
    metrics = json.loads(METRICS_REPORT.read_text(encoding="utf-8"))
    for scope in ("core", "v4"):
        block = metrics[scope]
        assert "linear_regression" in block["models"]
        assert "decision_tree" in block["models"]
        assert block["models"]["linear_regression"]["mandatory"] is True
        assert block["models"]["decision_tree"]["mandatory"] is True
        assert block["best_model"] in block["models"]
        for key, m in block["models"].items():
            tm = m["test_metrics"]
            assert tm["mae"] > 0
            assert tm["rmse"] >= tm["mae"]
            assert tm["r2"] > 0.45, f"Unexpectedly low R² for {scope}/{key}: {tm['r2']}"
            assert (ARTIFACTS_DIR / f"{scope}_{key}.joblib").exists()
            assert len(m["actual_vs_predicted"]) >= 40
            assert len(m["residual_histogram"]) >= 8


def test_unseen_category_handling_in_pipelines():
    pipe = joblib.load(ARTIFACTS_DIR / "core_linear_regression.joblib")
    dt_pipe = joblib.load(ARTIFACTS_DIR / "core_decision_tree.joblib")
    sample = pd.DataFrame(
        [
            {
                "vehicle_age": 4,
                "km_driven": 45000,
                "mileage": 20.5,
                "engine": 1197.0,
                "max_power": 82.0,
                "seats": 5,
                "power_per_liter": round(82.0 / 1.197, 2),
                "km_per_year": 11250.0,
                "brand": "UnknownFutureBrand",
                "model": "PhantomEV",
                "seller_type": "Individual",
                "fuel_type": "Hydrogen",
                "transmission_type": "Manual",
            }
        ]
    )
    assert sample.columns.tolist() == CORE_NUMERIC_FEATURES + CORE_CATEGORICAL_FEATURES
    p_lr = float(pipe.predict(sample)[0])
    p_dt = float(dt_pipe.predict(sample)[0])
    assert isinstance(p_lr, float) and p_lr == p_lr  # not NaN
    assert isinstance(p_dt, float) and p_dt > 0


def test_eda_report_complete():
    assert EDA_REPORT.exists()
    eda = json.loads(EDA_REPORT.read_text(encoding="utf-8"))
    assert eda["summary"]["total_clean_records"] >= 14000
    assert len(eda["top_brands"]) >= 10
    assert len(eda["age_depreciation"]) >= 10
    assert len(eda["v4_insights"]["owner_breakdown"]) >= 3
