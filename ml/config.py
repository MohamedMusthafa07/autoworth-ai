"""Central configuration for AutoWorth AI ML pipeline."""

from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_DATA_DIR = ROOT_DIR / "data" / "raw"
PROCESSED_DATA_DIR = ROOT_DIR / "data" / "processed"
ARTIFACTS_DIR = ROOT_DIR / "ml" / "artifacts"
PLOTS_DIR = ARTIFACTS_DIR / "plots"

CORE_TRAIN_RAW = RAW_DATA_DIR / "cardekho_core_train_raw.csv"
CORE_TEST_RAW = RAW_DATA_DIR / "cardekho_core_test_raw.csv"
V4_RAW = RAW_DATA_DIR / "cardekho_v4_raw.csv"

CORE_PROCESSED = PROCESSED_DATA_DIR / "cardekho_core_clean.csv"
V4_PROCESSED = PROCESSED_DATA_DIR / "cardekho_v4_clean.csv"
PREPROCESS_REPORT = ARTIFACTS_DIR / "preprocess_report.json"
EDA_REPORT = ARTIFACTS_DIR / "eda.json"
METRICS_REPORT = ARTIFACTS_DIR / "metrics.json"

RANDOM_STATE = 42
TEST_SIZE = 0.20

# Reference year for deriving vehicle_age from v4 `Year` and mapping core `vehicle_age` -> `estimated_year`.
# CarDekho core & v4 snapshots were collected around 2020-2022; using 2022 for v4 and recording snapshot year honestly.
CORE_SNAPSHOT_YEAR = 2021
V4_SNAPSHOT_YEAR = 2022

CORE_NUMERIC_FEATURES = [
    "vehicle_age",
    "km_driven",
    "mileage",
    "engine",
    "max_power",
    "seats",
    "power_per_liter",
    "km_per_year",
]
CORE_CATEGORICAL_FEATURES = [
    "brand",
    "model",
    "seller_type",
    "fuel_type",
    "transmission_type",
]

V4_NUMERIC_FEATURES = [
    "vehicle_age",
    "km_driven",
    "engine",
    "max_power",
    "torque_nm",
    "seats",
    "fuel_tank_capacity",
    "power_per_liter",
    "km_per_year",
]
V4_CATEGORICAL_FEATURES = [
    "brand",
    "model_short",
    "fuel_type",
    "transmission_type",
    "owner",
    "seller_type",
    "location",
    "drivetrain",
]
