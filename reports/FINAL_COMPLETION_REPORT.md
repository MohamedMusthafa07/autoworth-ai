# AutoWorth AI — Final Project Completion Report

## 1. Project Overview
**AutoWorth AI** is a full-stack, spec-driven used-car valuation and market intelligence web application for **India (INR)**, built for **SAM AI Technologies — Internship Task 1 (Used Car Price Prediction)** on a **₹0 API budget**.

## 2. Internship Requirement Checklist
- [x] Collect a genuine used-car dataset (`15,411` core + `2,059` v4 CarDekho India records)
- [x] Clean missing, duplicate, and invalid values (`15,240` core clean, `2,056` v4 clean)
- [x] Encode categorical data (`OneHotEncoder(handle_unknown="ignore")` inside `ColumnTransformer`)
- [x] Train **Linear Regression** (mandatory)
- [x] Train **Decision Tree Regression** (mandatory)
- [x] Compare model performance fairly on identical held-out 80/20 splits (MAE, RMSE, R², MAPE, 5-fold CV)
- [x] Predict selling prices for new vehicle inputs with INR formatting, error bands & limitations

## 3. Complete Feature Checklist
- Landing page with live dataset/model stats & featured Indian cars
- Price Prediction Wizard (`/predict`) supporting Core 15K & v4 (Owner/City) datasets, custom/unseen car mode, 4-model comparison chart, grounded explanations, star feedback, and PDF export
- Vehicle Intelligence Catalog (`/vehicles`) with search, brand/fuel/transmission/sort filters, pagination, and SQLite bookmarking
- Vehicle Detail (`/vehicles/[slug]`) with real Wikimedia Commons photo gallery, licence/author attribution, depreciation chart, and sample listings
- Side-by-Side Vehicle Comparison (`/compare`) for up to 3 vehicles
- ML Evaluation Lab (`/models`) with metrics table, Test vs CV R², Actual vs Predicted scatter, residual histogram, and feature drivers
- EDA Analytics (`/analytics`) with price distribution, age depreciation, top brands, correlations, and v4 owner/city insights
- Prediction History & Saved Vehicles (`/history`) with SQLite persistence & ReportLab PDF downloads
- About & Methodology (`/about`)

## 4. Technology Stack
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend**: FastAPI, Pydantic v2, Uvicorn, SQLite, ReportLab PDF
- **ML**: Pandas, NumPy, scikit-learn Pipelines, Matplotlib, Joblib
- **QA**: Pytest, FastAPI TestClient, Playwright Chromium

## 5. Dataset Provenance, Quality & Preprocessing
- **Core**: `BALAJIHARIDASAN/Cardekho_pricing_project` (Apache-2.0 mirror) — `15,411` raw → `167` duplicates removed, `4` invalid removed → **`15,240` clean rows** across **31 brands** and **120 models** (1992–2021).
- **v4 Supplement**: `skills-cogrammar/C7-Lecture-Backpack` (MIT mirror) — `2,059` raw → **`2,056` clean rows** (2010–2022) adding `owner`, `location`, `drivetrain`, `torque_nm`, `fuel_tank_capacity`.

## 6. Genuine ML Evaluation Results

### Core Dataset (`15,240` rows — 80/20 split: `12,192` train / `3,048` test)
- **Linear Regression (Mandatory)**: Test R² = `0.7709`, 5-Fold CV R² = `0.7262`, MAE = `₹1,70,511`, RMSE = `₹3,78,016`, MAPE = `29.6%`
- **Decision Tree Regression (Mandatory)**: Test R² = `0.8088`, 5-Fold CV R² = `0.8230`, MAE = `₹1,13,116`, RMSE = `₹3,45,350`, MAPE = `15.0%`
- **Random Forest Regression**: Test R² = `0.9191`, 5-Fold CV R² = `0.8573`, MAE = `₹96,501`, RMSE = `₹2,24,599`, MAPE = `13.4%`
- **Gradient Boosting Regression (Selected Best)**: Test R² = `0.9266`, 5-Fold CV R² = `0.8191`, MAE = `₹97,805`, RMSE = `₹2,13,914`, MAPE = `14.0%`

### v4 Dataset (`2,056` rows — 80/20 split)
- **Linear Regression (Mandatory)**: Test R² = `0.6673`, MAE = `₹5,92,577`, RMSE = `₹16,14,825`
- **Decision Tree Regression (Mandatory)**: Test R² = `0.7838`, MAE = `₹4,29,676`, RMSE = `₹13,01,805`
- **Random Forest Regression**: Test R² = `0.8077`, MAE = `₹3,33,060`, RMSE = `₹12,27,704`
- **Gradient Boosting Regression (Selected Best)**: Test R² = `0.8740`, MAE = `₹2,91,122`, RMSE = `₹9,93,903`

**Selected Model**: **Gradient Boosting Regression** — lowest held-out test RMSE and highest R² on both datasets.

## 7. Verification Summary
- **Pytest**: `13 / 13 PASSED` (`tests/test_ml_pipeline.py`, `tests/test_images.py`, `tests/test_api.py`)
- **Security Audit**: `0` leaked secrets, `0` unsafe `eval`/`pickle.load`/`dangerouslySetInnerHTML`, parameterized SQLite queries, security headers verified.
- **Playwright Browser QA**: `8 / 8` scenarios passed across Desktop (`1440x900`), Tablet (`768x1024`), Mobile (`390x844`), and Small Mobile (`360x640`) with `0` console/page/API errors, `7/7` real images loaded, and `0px` horizontal overflow.
- **Production Build**: `npm run lint` (0 errors), `npx tsc --noEmit` (0 errors), `npm run build` (PASS).

## 8. Known Limitations
- Historical dataset snapshots (`2021` core, `2022` v4) do not reflect post-snapshot showroom price inflation.
- Physical condition, accident/insurance history, service records, and state RTO transfer fees are not in the dataset.

## 9. Local Setup & Demo
See [`README.md`](../README.md) and [`docs/INTERNSHIP_SUBMISSION.md`](../docs/INTERNSHIP_SUBMISSION.md).
