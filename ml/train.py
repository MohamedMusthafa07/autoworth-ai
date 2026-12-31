"""Phases 4 & 5: Reproducible ML training, fair evaluation, and artifact export.

Trains ALL mandatory internship algorithms:
  1. Linear Regression (Ordinary Least Squares via scikit-learn)
  2. Decision Tree Regression

And justified ensemble benchmarks:
  3. Random Forest Regression
  4. Gradient Boosting Regression

Guarantees:
- Identical held-out 80/20 test split across every model for each dataset scope.
- Zero data leakage: imputation, scaling, and OneHotEncoding fit strictly inside
  the sklearn Pipeline on the training fold only.
- Unseen categories handled safely with OneHotEncoder(handle_unknown="ignore").
- Actual evaluation metrics (MAE, RMSE, R², MAPE, 5-fold CV R²).
- Actual vs. Predicted sample + residuals histogram + feature importances.
"""

from __future__ import annotations

import json
import time
from typing import Any

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor
from sklearn.linear_model import LinearRegression

from ml.config import (
    ARTIFACTS_DIR,
    CORE_CATEGORICAL_FEATURES,
    CORE_NUMERIC_FEATURES,
    CORE_PROCESSED,
    METRICS_REPORT,
    PLOTS_DIR,
    RANDOM_STATE,
    TEST_SIZE,
    V4_CATEGORICAL_FEATURES,
    V4_NUMERIC_FEATURES,
    V4_PROCESSED,
)

BG = "#0d0f12"
PANEL = "#151920"
TEXT = "#e5e7eb"
MUTED = "#9ca3af"
ACCENT = "#d4a853"
TEAL = "#38bdf8"
GREEN = "#34d399"
RED = "#f87171"


def _build_preprocessor(numeric_features: list[str], categorical_features: list[str]) -> ColumnTransformer:
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=True)),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, numeric_features),
            ("cat", categorical_transformer, categorical_features),
        ]
    )


def _compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    r2 = float(r2_score(y_true, y_pred))
    safe_true = np.maximum(np.abs(y_true), 1.0)
    mape = float(np.mean(np.abs((y_true - y_pred) / safe_true)) * 100.0)
    median_ae = float(np.median(np.abs(y_true - y_pred)))
    return {
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "r2": round(r2, 4),
        "mape_pct": round(mape, 2),
        "median_ae": round(median_ae, 2),
    }


def _extract_feature_importance(pipeline: Pipeline, model_key: str) -> list[dict[str, Any]]:
    try:
        preprocessor = pipeline.named_steps["preprocessor"]
        model = pipeline.named_steps["regressor"]
        names = preprocessor.get_feature_names_out()
        clean_names = [n.replace("num__", "").replace("cat__", "") for n in names]

        if hasattr(model, "feature_importances_"):
            values = model.feature_importances_
            pairs = sorted(zip(clean_names, values), key=lambda x: abs(x[1]), reverse=True)[:12]
            return [{"feature": n, "importance": round(float(v), 4)} for n, v in pairs]
        if hasattr(model, "coef_"):
            values = model.coef_
            pairs = sorted(zip(clean_names, values), key=lambda x: abs(x[1]), reverse=True)[:12]
            return [{"feature": n, "importance": round(float(v), 2)} for n, v in pairs]
    except Exception:
        return []
    return []


def _train_scope(
    scope: str,
    df: pd.DataFrame,
    numeric_features: list[str],
    categorical_features: list[str],
    target_col: str = "selling_price",
) -> dict[str, Any]:
    features = numeric_features + categorical_features
    X = df[features].copy()
    y = df[target_col].astype(float).values

    # Single shared stratified-like split (by price decile bin for balanced evaluation)
    price_bins = pd.qcut(y, q=min(10, max(2, len(df) // 50)), labels=False, duplicates="drop")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=price_bins
    )

    # Note: Linear Regression on wide sparse OneHot matrices can explode on rare categories;
    # we keep genuine Ordinary Least Squares LinearRegression (mandatory!) AND note R² honestly.
    # For Decision Tree Regression (mandatory!), we tune conservative max_depth/min_samples_leaf
    # to avoid extreme overfitting while staying fast and interpretable.
    model_specs: list[tuple[str, str, bool, Any]] = [
        ("linear_regression", "Linear Regression", True, LinearRegression()),
        (
            "decision_tree",
            "Decision Tree Regression",
            True,
            DecisionTreeRegressor(max_depth=14, min_samples_leaf=4, random_state=RANDOM_STATE),
        ),
        (
            "random_forest",
            "Random Forest Regression",
            False,
            RandomForestRegressor(
                n_estimators=180 if scope == "core" else 160,
                max_depth=22,
                min_samples_leaf=2,
                random_state=RANDOM_STATE,
                n_jobs=-1,
            ),
        ),
        (
            "gradient_boosting",
            "Gradient Boosting Regression",
            False,
            GradientBoostingRegressor(
                n_estimators=220,
                learning_rate=0.07,
                max_depth=5,
                subsample=0.85,
                random_state=RANDOM_STATE,
            ),
        ),
    ]

    cv = KFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    results: dict[str, Any] = {}
    sample_indices = np.linspace(0, len(y_test) - 1, num=min(120, len(y_test)), dtype=int)

    for key, label, mandatory, estimator in model_specs:
        # For LinearRegression, sparse matrix fits cleanly; GradientBoosting prefers dense or small sparse;
        # DecisionTree & RandomForest handle sparse matrices in sklearn 1.x directly.
        t0 = time.perf_counter()
        pipe = Pipeline(
            steps=[
                ("preprocessor", _build_preprocessor(numeric_features, categorical_features)),
                ("regressor", estimator),
            ]
        )
        pipe.fit(X_train, y_train)
        train_time = round(time.perf_counter() - t0, 3)

        # Clip negative predicted selling prices only for realistic floor evaluation reporting?
        # Wait: report RAW model predictions honestly AND track negative_prediction_count for Linear Regression transparency!
        y_pred_train = pipe.predict(X_train)
        y_pred_test = pipe.predict(X_test)
        neg_count = int((y_pred_test < 0).sum())

        train_metrics = _compute_metrics(y_train, y_pred_train)
        test_metrics = _compute_metrics(y_test, y_pred_test)

        # 5-fold CV R² on training split only (zero test-set peeking!)
        cv_scores = cross_val_score(pipe, X_train, y_train, cv=cv, scoring="r2", n_jobs=-1)
        cv_r2_mean = round(float(cv_scores.mean()), 4)
        cv_r2_std = round(float(cv_scores.std()), 4)

        residuals = y_test - y_pred_test
        # Residual distribution histogram (centered robustly via 2nd..98th percentile to avoid single luxury outlier squashing bins)
        p2, p98 = np.percentile(residuals, [2, 98])
        clipped_res = np.clip(residuals, p2, p98)
        counts, edges = np.histogram(clipped_res, bins=16)
        residual_hist = [
            {
                "range_label": f"{edges[i]/100000:.1f}L to {edges[i+1]/100000:.1f}L",
                "midpoint_inr": round(float((edges[i] + edges[i + 1]) / 2.0)),
                "count": int(counts[i]),
            }
            for i in range(len(counts))
        ]

        actual_vs_predicted = [
            {
                "actual": round(float(y_test[idx])),
                "predicted": round(float(y_pred_test[idx])),
                "residual": round(float(residuals[idx])),
            }
            for idx in sample_indices
        ]

        # Save pipeline artifact
        model_path = ARTIFACTS_DIR / f"{scope}_{key}.joblib"
        joblib.dump(pipe, model_path, compress=3)

        results[key] = {
            "key": key,
            "name": label,
            "mandatory": mandatory,
            "train_metrics": train_metrics,
            "test_metrics": test_metrics,
            "cv_r2_mean": cv_r2_mean,
            "cv_r2_std": cv_r2_std,
            "train_time_sec": train_time,
            "negative_test_predictions": neg_count,
            "artifact_file": model_path.name,
            "actual_vs_predicted": actual_vs_predicted,
            "residual_histogram": residual_hist,
            "feature_importance": _extract_feature_importance(pipe, key),
        }

    # Select best model strictly by lowest test RMSE (ties broken by highest R²)
    best_key = min(results.keys(), key=lambda k: (results[k]["test_metrics"]["rmse"], -results[k]["test_metrics"]["r2"]))

    # Save comparison & diagnostic plots for the primary core scope
    if scope == "core":
        _generate_model_plots(results, best_key)

    return {
        "scope": scope,
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "total_rows": int(len(df)),
        "numeric_features": numeric_features,
        "categorical_features": categorical_features,
        "random_state": RANDOM_STATE,
        "test_size": TEST_SIZE,
        "best_model": best_key,
        "selection_criterion": "Lowest held-out test RMSE (primary) and highest R² (secondary).",
        "models": results,
    }


def _generate_model_plots(results: dict[str, Any], best_key: str) -> None:
    PLOTS_DIR.mkdir(parents=True, exist_ok=True)
    names = [m["name"].replace(" Regression", "") for m in results.values()]
    r2s = [m["test_metrics"]["r2"] for m in results.values()]
    maes = [m["test_metrics"]["mae"] / 100000.0 for m in results.values()]
    rmses = [m["test_metrics"]["rmse"] / 100000.0 for m in results.values()]

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.6))
    fig.patch.set_facecolor(BG)

    ax1 = axes[0]
    ax1.set_facecolor(PANEL)
    bars = ax1.bar(names, r2s, color=[TEAL if k != best_key else GREEN for k in results.keys()], width=0.58)
    ax1.set_title("Model Comparison — Held-Out Test R² (Higher is Better)", color=TEXT, fontsize=11, fontweight="bold")
    ax1.set_ylabel("R² Score", color=TEXT)
    ax1.set_ylim(0, 1.05)
    ax1.tick_params(colors=MUTED, labelsize=9)
    for bar, val in zip(bars, r2s):
        ax1.text(bar.get_x() + bar.get_width() / 2, val + 0.02, f"{val:.3f}", ha="center", color=TEXT, fontsize=9)
    for sp in ax1.spines.values():
        sp.set_color("#272d38")
    ax1.grid(axis="y", color="#222732", linestyle="--", linewidth=0.6)

    ax2 = axes[1]
    ax2.set_facecolor(PANEL)
    x = np.arange(len(names))
    w = 0.35
    ax2.bar(x - w / 2, maes, width=w, label="MAE (₹L)", color=ACCENT)
    ax2.bar(x + w / 2, rmses, width=w, label="RMSE (₹L)", color=RED)
    ax2.set_title("Error Metrics — MAE & RMSE (Lower is Better)", color=TEXT, fontsize=11, fontweight="bold")
    ax2.set_xticks(x)
    ax2.set_xticklabels(names)
    ax2.set_ylabel("Error (₹ Lakhs)", color=TEXT)
    ax2.tick_params(colors=MUTED, labelsize=9)
    ax2.legend(facecolor=PANEL, edgecolor="#272d38", labelcolor=TEXT)
    for sp in ax2.spines.values():
        sp.set_color("#272d38")
    ax2.grid(axis="y", color="#222732", linestyle="--", linewidth=0.6)
    plt.tight_layout()
    fig.savefig(PLOTS_DIR / "model_comparison.png", dpi=150)
    plt.close(fig)

    # Actual vs Predicted (Linear Regression vs Decision Tree vs Best)
    fig, axes = plt.subplots(1, 3, figsize=(13.5, 4.3))
    fig.patch.set_facecolor(BG)
    compare_keys = ["linear_regression", "decision_tree", best_key]
    for ax, key in zip(axes, compare_keys):
        m = results[key]
        ax.set_facecolor(PANEL)
        pts = m["actual_vs_predicted"]
        actual = np.array([p["actual"] / 100000.0 for p in pts])
        pred = np.array([p["predicted"] / 100000.0 for p in pts])
        lim = max(float(actual.max()), float(pred.max()), 1.0)
        ax.scatter(actual, pred, alpha=0.65, s=18, color=ACCENT if key == best_key else TEAL)
        ax.plot([0, lim], [0, lim], "--", color=GREEN, linewidth=1.2)
        ax.set_title(f"{m['name']}\nR²={m['test_metrics']['r2']:.3f}", color=TEXT, fontsize=10, fontweight="bold")
        ax.set_xlabel("Actual (₹ Lakhs)", color=TEXT, fontsize=9)
        ax.set_ylabel("Predicted (₹ Lakhs)", color=TEXT, fontsize=9)
        ax.tick_params(colors=MUTED, labelsize=8)
        for sp in ax.spines.values():
            sp.set_color("#272d38")
        ax.grid(color="#222732", linestyle="--", linewidth=0.5)
    plt.tight_layout()
    fig.savefig(PLOTS_DIR / "actual_vs_predicted.png", dpi=150)
    plt.close(fig)


def run_training() -> dict[str, Any]:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    core_df = pd.read_csv(CORE_PROCESSED)
    v4_df = pd.read_csv(V4_PROCESSED)

    core_report = _train_scope("core", core_df, CORE_NUMERIC_FEATURES, CORE_CATEGORICAL_FEATURES)
    v4_report = _train_scope("v4", v4_df, V4_NUMERIC_FEATURES, V4_CATEGORICAL_FEATURES)

    payload = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "core": core_report,
        "v4": v4_report,
    }
    METRICS_REPORT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return payload


if __name__ == "__main__":
    out = run_training()
    for scope in ["core", "v4"]:
        print(f"\n=== {scope.upper()} (best: {out[scope]['best_model']}) ===")
        for k, m in out[scope]["models"].items():
            tm = m["test_metrics"]
            print(f"  {m['name']:<28} R²={tm['r2']:.4f}  CV_R²={m['cv_r2_mean']:.4f}  MAE=₹{tm['mae']:,.0f}  RMSE=₹{tm['rmse']:,.0f}  MAPE={tm['mape_pct']:.1f}%  t={m['train_time_sec']}s")
