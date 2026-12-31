"""Environment-driven backend settings (no hardcoded secrets)."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT_DIR / ".env")

ENV = os.getenv("AUTOWORTH_ENV", "development")
DB_PATH = Path(os.getenv("AUTOWORTH_DB_PATH", str(ROOT_DIR / "backend" / "autoworth.db")))
if not DB_PATH.is_absolute():
    DB_PATH = ROOT_DIR / DB_PATH

PROCESSED_DIR = ROOT_DIR / "data" / "processed"
ARTIFACTS_DIR = ROOT_DIR / "ml" / "artifacts"
CORE_CSV = PROCESSED_DIR / "cardekho_core_clean.csv"
V4_CSV = PROCESSED_DIR / "cardekho_v4_clean.csv"
METRICS_JSON = ARTIFACTS_DIR / "metrics.json"
EDA_JSON = ARTIFACTS_DIR / "eda.json"
PREPROCESS_JSON = ARTIFACTS_DIR / "preprocess_report.json"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("AUTOWORTH_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if origin.strip()
]

WIKIMEDIA_USER_AGENT = os.getenv(
    "AUTOWORTH_WIKIMEDIA_USER_AGENT",
    "AutoWorthAI/1.0 (https://github.com/MohamedMusthafa07/autoworth-ai; SAM-AI-Internship)",
)
IMAGE_CACHE_TTL_HOURS = int(os.getenv("AUTOWORTH_IMAGE_CACHE_TTL_HOURS", "168"))
CORE_SNAPSHOT_YEAR = 2021
V4_SNAPSHOT_YEAR = 2022
