"""Phase 2: Reproducible dataset cleaning, deduplication, and feature engineering.

Keeps raw files untouched in data/raw/ and writes cleaned datasets to data/processed/.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from ml.config import (
    ARTIFACTS_DIR,
    CORE_PROCESSED,
    CORE_SNAPSHOT_YEAR,
    CORE_TEST_RAW,
    CORE_TRAIN_RAW,
    PREPROCESS_REPORT,
    PROCESSED_DATA_DIR,
    V4_PROCESSED,
    V4_RAW,
    V4_SNAPSHOT_YEAR,
)


def _extract_float(value: Any) -> float | None:
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return None
    text = str(value).strip()
    if not text:
        return None
    match = re.search(r"(\d+(?:\.\d+)?)", text.replace(",", ""))
    if not match:
        return None
    return float(match.group(1))


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", str(text).lower()).strip("-")
    return slug or "unknown"


def clean_core_dataset() -> tuple[pd.DataFrame, dict[str, Any]]:
    train_raw = pd.read_csv(CORE_TRAIN_RAW)
    test_raw = pd.read_csv(CORE_TEST_RAW)
    df = pd.concat([train_raw, test_raw], ignore_index=True)

    unnamed_cols = [c for c in df.columns if c.lower().startswith("unnamed")]
    if unnamed_cols:
        df = df.drop(columns=unnamed_cols)

    initial_rows = int(len(df))
    missing_before = {k: int(v) for k, v in df.isna().sum().to_dict().items()}

    # Standardize text columns
    for col in ["car_name", "brand", "model", "seller_type", "fuel_type", "transmission_type"]:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip().str.replace(r"\s+", " ", regex=True)

    # Numeric coercion
    numeric_cols = ["vehicle_age", "km_driven", "mileage", "engine", "max_power", "seats", "selling_price"]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    # Drop exact duplicate listings before feature engineering
    dupes_removed = int(df.duplicated().sum())
    df = df.drop_duplicates().reset_index(drop=True)

    # Record invalid value removals honestly
    invalid_reasons: dict[str, int] = {}

    def filter_mask(mask: pd.Series, reason: str) -> None:
        nonlocal df
        bad = int((~mask).sum())
        invalid_reasons[reason] = bad
        df = df.loc[mask].reset_index(drop=True)

    filter_mask(df["selling_price"].notna() & (df["selling_price"] >= 20000) & (df["selling_price"] <= 50000000), "selling_price_out_of_range")
    filter_mask(df["vehicle_age"].notna() & (df["vehicle_age"] >= 0) & (df["vehicle_age"] <= 35), "vehicle_age_out_of_range")
    filter_mask(df["km_driven"].notna() & (df["km_driven"] > 0) & (df["km_driven"] <= 1000000), "km_driven_out_of_range")
    filter_mask(df["engine"].notna() & (df["engine"] >= 600) & (df["engine"] <= 7000), "engine_cc_invalid")
    filter_mask(df["max_power"].notna() & (df["max_power"] >= 25) & (df["max_power"] <= 1000), "max_power_invalid")
    filter_mask(df["mileage"].notna() & (df["mileage"] >= 4) & (df["mileage"] <= 45), "mileage_invalid")
    filter_mask(df["seats"].notna() & (df["seats"] >= 2) & (df["seats"] <= 10), "seats_invalid")

    df["seats"] = df["seats"].round().astype(int)
    df["vehicle_age"] = df["vehicle_age"].round().astype(int)
    df["km_driven"] = df["km_driven"].round().astype(int)
    df["selling_price"] = df["selling_price"].round().astype(int)

    # Clean brand display anomalies
    df["brand"] = df["brand"].replace({"Maruti": "Maruti Suzuki", "ISUZU": "Isuzu"})
    df["car_name"] = df["brand"] + " " + df["model"]
    df["slug"] = (df["brand"] + "-" + df["model"]).map(_slugify)

    # Engineered features (deterministic, row-local — zero target leakage!)
    df["estimated_year"] = CORE_SNAPSHOT_YEAR - df["vehicle_age"]
    df["power_per_liter"] = (df["max_power"] / (df["engine"] / 1000.0)).round(2)
    df["km_per_year"] = (df["km_driven"] / np.maximum(df["vehicle_age"], 1)).round(1)

    # Flag extreme upper-tail luxury outliers (> 99.5 percentile) for EDA transparency without deleting genuine cars
    price_p995 = float(df["selling_price"].quantile(0.995))
    df["is_luxury_tail"] = df["selling_price"] > price_p995

    missing_after = {k: int(v) for k, v in df.isna().sum().to_dict().items()}

    report = {
        "dataset": "cardekho_core",
        "source_mirror": "https://github.com/BALAJIHARIDASAN/Cardekho_pricing_project",
        "mirror_license": "Apache-2.0",
        "initial_rows": initial_rows,
        "missing_before": missing_before,
        "duplicates_removed": dupes_removed,
        "invalid_removed": invalid_reasons,
        "total_invalid_removed": int(sum(invalid_reasons.values())),
        "clean_rows": int(len(df)),
        "missing_after": missing_after,
        "unique_brands": int(df["brand"].nunique()),
        "unique_models": int(df["slug"].nunique()),
        "year_range": [int(df["estimated_year"].min()), int(df["estimated_year"].max())],
        "price_range_inr": [int(df["selling_price"].min()), int(df["selling_price"].max())],
        "luxury_tail_threshold_inr": round(price_p995),
        "luxury_tail_count": int(df["is_luxury_tail"].sum()),
        "snapshot_reference_year": CORE_SNAPSHOT_YEAR,
    }
    return df, report


def clean_v4_dataset() -> tuple[pd.DataFrame, dict[str, Any]]:
    df = pd.read_csv(V4_RAW)
    initial_rows = int(len(df))
    missing_before = {k: int(v) for k, v in df.isna().sum().to_dict().items()}

    df = df.rename(
        columns={
            "Make": "brand",
            "Model": "model_full",
            "Price": "selling_price",
            "Year": "year",
            "Kilometer": "km_driven",
            "Fuel Type": "fuel_type",
            "Transmission": "transmission_type",
            "Location": "location",
            "Color": "color",
            "Owner": "owner",
            "Seller Type": "seller_type",
            "Engine": "engine_raw",
            "Max Power": "max_power_raw",
            "Max Torque": "torque_raw",
            "Drivetrain": "drivetrain",
            "Length": "length_mm",
            "Width": "width_mm",
            "Height": "height_mm",
            "Seating Capacity": "seats",
            "Fuel Tank Capacity": "fuel_tank_capacity",
        }
    )

    for col in ["brand", "model_full", "fuel_type", "transmission_type", "location", "color", "owner", "seller_type", "drivetrain"]:
        df[col] = df[col].fillna("Unknown").astype(str).str.strip().str.replace(r"\s+", " ", regex=True)

    # Extract concise model family (first token unless compound like "Land Rover" / "Wagon R" / "Grand i10")
    def short_model(full: str) -> str:
        tokens = full.split()
        if not tokens:
            return "Unknown"
        two = " ".join(tokens[:2]).lower()
        if two in {"wagon r", "grand i10", "xuv 500", "xuv 300", "xuv 700", "range rover", "cr v", "hr v", "c class", "e class", "s class", "a class", "q 3", "q 5", "q 7", "s presso", "i10 nios", "swift dzire"} and len(tokens) >= 2:
            return " ".join(tokens[:2])
        return tokens[0]

    df["model_short"] = df["model_full"].map(short_model)
    df["engine"] = df["engine_raw"].map(_extract_float)
    df["max_power"] = df["max_power_raw"].map(_extract_float)
    df["torque_nm"] = df["torque_raw"].map(_extract_float)

    for col in ["selling_price", "year", "km_driven", "seats", "fuel_tank_capacity", "length_mm", "width_mm", "height_mm"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    dupes_removed = int(df.duplicated(subset=["brand", "model_full", "year", "km_driven", "selling_price", "location"]).sum())
    df = df.drop_duplicates(subset=["brand", "model_full", "year", "km_driven", "selling_price", "location"]).reset_index(drop=True)

    invalid_reasons: dict[str, int] = {}

    def filter_mask(mask: pd.Series, reason: str) -> None:
        nonlocal df
        bad = int((~mask).sum())
        invalid_reasons[reason] = bad
        df = df.loc[mask].reset_index(drop=True)

    filter_mask(df["selling_price"].notna() & (df["selling_price"] >= 20000) & (df["selling_price"] <= 50000000), "selling_price_out_of_range")
    filter_mask(df["year"].notna() & (df["year"] >= 1995) & (df["year"] <= V4_SNAPSHOT_YEAR), "year_out_of_range")
    filter_mask(df["km_driven"].notna() & (df["km_driven"] > 0) & (df["km_driven"] <= 1000000), "km_driven_out_of_range")

    # Normalize owner values consistently
    owner_map = {
        "First": "First Owner",
        "Second": "Second Owner",
        "Third": "Third Owner",
        "Fourth": "Fourth & Above",
        "4 or More": "Fourth & Above",
        "UnRegistered Car": "Unregistered",
    }
    df["owner"] = df["owner"].replace(owner_map)

    df["year"] = df["year"].round().astype(int)
    df["vehicle_age"] = np.maximum(0, V4_SNAPSHOT_YEAR - df["year"])
    df["km_driven"] = df["km_driven"].round().astype(int)
    df["selling_price"] = df["selling_price"].round().astype(int)

    # Note: remaining missing numeric values in engine/max_power/torque_nm/seats/fuel_tank_capacity
    # are imputed inside sklearn Pipeline (median fit strictly on train fold) to prevent leakage!
    df["power_per_liter"] = np.where(
        df["max_power"].notna() & df["engine"].notna() & (df["engine"] > 0),
        (df["max_power"] / (df["engine"] / 1000.0)).round(2),
        np.nan,
    )
    df["km_per_year"] = (df["km_driven"] / np.maximum(df["vehicle_age"], 1)).round(1)
    df["slug"] = (df["brand"] + "-" + df["model_short"]).map(_slugify)

    keep_cols = [
        "slug",
        "brand",
        "model_short",
        "model_full",
        "year",
        "vehicle_age",
        "km_driven",
        "fuel_type",
        "transmission_type",
        "owner",
        "seller_type",
        "location",
        "color",
        "drivetrain",
        "engine",
        "max_power",
        "torque_nm",
        "seats",
        "fuel_tank_capacity",
        "length_mm",
        "width_mm",
        "height_mm",
        "power_per_liter",
        "km_per_year",
        "selling_price",
    ]
    df = df[keep_cols]

    missing_after = {k: int(v) for k, v in df.isna().sum().to_dict().items()}
    report = {
        "dataset": "cardekho_v4",
        "source_mirror": "https://github.com/skills-cogrammar/C7-Lecture-Backpack",
        "mirror_license": "MIT",
        "initial_rows": initial_rows,
        "missing_before": missing_before,
        "duplicates_removed": dupes_removed,
        "invalid_removed": invalid_reasons,
        "total_invalid_removed": int(sum(invalid_reasons.values())),
        "clean_rows": int(len(df)),
        "missing_after_note": "Remaining numeric NaNs in v4 are imputed strictly inside the sklearn train Pipeline to avoid leakage.",
        "missing_after": missing_after,
        "unique_brands": int(df["brand"].nunique()),
        "unique_locations": int(df["location"].nunique()),
        "owner_categories": sorted(df["owner"].unique().tolist()),
        "year_range": [int(df["year"].min()), int(df["year"].max())],
        "price_range_inr": [int(df["selling_price"].min()), int(df["selling_price"].max())],
        "snapshot_reference_year": V4_SNAPSHOT_YEAR,
    }
    return df, report


def run_preprocessing() -> dict[str, Any]:
    PROCESSED_DATA_DIR.mkdir(parents=True, exist_ok=True)
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    core_df, core_report = clean_core_dataset()
    v4_df, v4_report = clean_v4_dataset()

    core_df.to_csv(CORE_PROCESSED, index=False)
    v4_df.to_csv(V4_PROCESSED, index=False)

    combined = {"core": core_report, "v4": v4_report}
    PREPROCESS_REPORT.write_text(json.dumps(combined, indent=2), encoding="utf-8")
    return combined


if __name__ == "__main__":
    result = run_preprocessing()
    print(json.dumps({
        "core_clean_rows": result["core"]["clean_rows"],
        "core_dupes_removed": result["core"]["duplicates_removed"],
        "v4_clean_rows": result["v4"]["clean_rows"],
        "v4_dupes_removed": result["v4"]["duplicates_removed"],
    }, indent=2))
