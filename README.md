# AutoWorth AI

> **Premium Used Car Price Prediction & Market Intelligence for India (INR)**  
> Built for **SAM AI Technologies — Internship Task 1 (Used Car Price Prediction)** using Spec-Driven Development (`OpenSpec`), genuine Indian market datasets, leak-free scikit-learn pipelines, and real Wikimedia Commons photography — on a **₹0 API budget**.

---

## Mandatory Internship Requirements Status

| # | Requirement | Status | Evidence |
|---|-------------|--------|----------|
| 1 | Collect genuine used-car dataset | Complete | `data/raw/` — 15,411 CarDekho core + 2,059 v4 records (`PROVENANCE.md`) |
| 2 | Clean missing, duplicate & invalid values | Complete | `ml/preprocess.py` → 15,240 clean core (167 dupes removed) + 2,056 v4 |
| 3 | Encode categorical features | Complete | `OneHotEncoder(handle_unknown="ignore")` inside `Pipeline` |
| 4 | Train **Linear Regression** | Complete | Test R² **0.7709**, MAE **₹1,70,511**, RMSE **₹3,78,016** |
| 5 | Train **Decision Tree Regression** | Complete | Test R² **0.8088**, MAE **₹1,13,116**, RMSE **₹3,45,350** |
| 6 | Compare model performance fairly | Complete | Same stratified 80/20 split, MAE/RMSE/R²/MAPE/5-fold CV, residuals |
| 7 | Predict prices for new vehicle inputs | Complete | `/predict` wizard + `POST /api/predict` + PDF export + warnings |

---

## Genuine ML Benchmark Results

### Core Dataset (`cardekho_core`, 15,240 cleaned Indian used cars, 31 brands — 80/20 split)

| Algorithm | Role | Test R² | 5-Fold CV R² | Test MAE | Test RMSE | MAPE | Fit Time |
|-----------|------|---------|--------------|----------|-----------|------|----------|
| **Linear Regression** | Mandatory | `0.7709` | `0.7262` | ₹1,70,511 | ₹3,78,016 | 29.6% | 1.04s |
| **Decision Tree Regression** | Mandatory | `0.8088` | `0.8230` | ₹1,13,116 | ₹3,45,350 | 15.0% | 0.53s |
| Random Forest Regression | Benchmark | `0.9191` | `0.8573` | ₹96,501 | ₹2,24,599 | 13.4% | 25.88s |
| **Gradient Boosting Regression** | **Selected Best** | **`0.9266`** | `0.8191` | **₹97,805** | **₹2,13,914** | 14.0% | 8.21s |

### Supplementary Dataset (`cardekho_v4`, 2,056 cleaned cars w/ Owner, City & Drivetrain)

| Algorithm | Role | Test R² | 5-Fold CV R² | Test MAE | Test RMSE | MAPE |
|-----------|------|---------|--------------|----------|-----------|------|
| Linear Regression | Mandatory | `0.6673` | `0.7459` | ₹5,92,577 | ₹16,14,825 | 64.3% |
| Decision Tree Regression | Mandatory | `0.7838` | `0.7361` | ₹4,29,676 | ₹13,01,805 | 24.3% |
| Random Forest Regression | Benchmark | `0.8077` | `0.8308` | ₹3,33,060 | ₹12,27,704 | 18.1% |
| **Gradient Boosting Regression** | **Selected Best** | **`0.8740`** | **`0.8410`** | **₹2,91,122** | **₹9,93,903** | **17.6%** |

![Model Comparison](ml/artifacts/plots/model_comparison.png)
![Actual vs Predicted](ml/artifacts/plots/actual_vs_predicted.png)

---

## Key Features
- **Price Prediction Wizard (`/predict`)**: Supports Core 15K and v4 (Owner & City) datasets, auto-filled model medians, custom/unseen car input mode, all-4-model comparison bar chart, grounded explanations, honest warnings, star feedback, and PDF export.
- **Vehicle Intelligence Catalog (`/vehicles` & `/vehicles/[slug]`)**: Search, brand/fuel/transmission/sort filters, pagination, real Wikipedia/Wikimedia Commons photos with licence & author attribution, depreciation trend chart, and SQLite bookmarking.
- **Side-by-Side Comparison (`/compare`)**: Compare up to 3 Indian vehicles across specs and resale price bands.
- **ML Evaluation Lab (`/models`)**: Complete metrics table, Test R² vs 5-fold CV, Actual vs Predicted scatter, residual histogram, and feature importance/drivers.
- **EDA Analytics (`/analytics`)**: Price distribution, age depreciation, top brands, correlation breakdown, and v4 ownership/city insights.
- **History & Saved Workspace (`/history`)**: SQLite persistence across refreshes + server-side ReportLab PDF downloads.

---

## Tech Stack
- **Frontend**: Next.js (App Router), React 19, TypeScript, Tailwind CSS, Recharts, Lucide Icons
- **Backend**: FastAPI, Pydantic v2, Uvicorn, SQLite (parameterized queries), ReportLab PDF
- **ML Pipeline**: Pandas, NumPy, scikit-learn Pipelines, Matplotlib, Joblib
- **Image Intelligence**: Wikipedia PageImages + Wikimedia Commons API (SQLite-cached, ₹0)
- **Testing**: Pytest, FastAPI TestClient, Playwright (Chromium)

---

## Local Setup & Run Instructions

### 1. Clone & install Python dependencies
```bash
git clone <your-repo-url>
cd autoworth-ai
python3 -m pip install -r backend/requirements.txt
cp .env.example .env
```

### 2. Run the reproducible ML pipeline (optional — artifacts are included)
```bash
python3 -m ml.preprocess
python3 -m ml.eda
python3 -m ml.train
```

### 3. Start the FastAPI backend
```bash
python3 -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

### 4. Install & start the Next.js frontend
```bash
cd frontend
npm install
npm run build
npm run start
```
Open `http://localhost:3000` (backend API docs at `http://localhost:8000/docs`).

### 5. Run automated tests
```bash
# Unit, ML pipeline, image intelligence & API integration tests
python3 -m pytest -v

# Real-user Playwright E2E browser QA (with backend + frontend running)
python3 tests/e2e/test_browser_qa.py
```

---

## Dataset Provenance & Disclaimers
See [`data/raw/PROVENANCE.md`](data/raw/PROVENANCE.md) for mirror URLs and licences (Apache-2.0 & MIT mirrors of public CarDekho India educational datasets). All photographs are fetched from Wikipedia / Wikimedia Commons with author & licence attribution and honest fallbacks when no verified match exists. Valuations are historical data-driven guides and do not account for physical condition, accident history, service records, or RTO taxes.
