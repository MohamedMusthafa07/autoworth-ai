# System Architecture & Technical Design Specification (SDD)

## 1. Architecture Diagram

```text
┌─────────────────────────────────────────────────────────────────┐
│                Next.js Frontend (TypeScript + Tailwind)         │
│  Landing │ Predict │ Vehicles │ Compare │ Models │ Analytics    │
│  History/Saved │ About/Docs  (Recharts + Lucide + Responsive)   │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP JSON (REST API + PDF stream)
┌──────────────────────────▼──────────────────────────────────────┐
│                   FastAPI Backend (Python 3.12)                 │
│  Security Headers │ CORS │ Pydantic v2 Validation │ Rate Guard  │
│  Routers: /health /vehicles /predict /models /analytics         │
│           /history /saved /feedback /reports                    │
├───────────────┬──────────────────────┬──────────────────────────┤
│ Prediction    │ Vehicle & Analytics  │ Real Image Intelligence  │
│ Service       │ Service              │ Service                  │
│ (.joblib      │ (Processed CSVs +    │ (Wikimedia Commons API + │
│  sklearn      │  eda.json +          │  license/author parser + │
│  pipelines)   │  metrics.json)       │  SQLite + disk cache)    │
└───────┬───────┴──────────┬───────────┴─────────────┬────────────┘
        │                  │                         │
┌───────▼──────────────────▼───────┐        ┌────────▼────────────┐
│  ML Training Pipeline (ml/)      │        │ SQLite Database     │
│  preprocess → eda → train → eval │        │ predictions, saved, │
│  data/raw → data/processed       │        │ image_cache,        │
│  → ml/artifacts/                 │        │ feedback            │
└──────────────────────────────────┘        └─────────────────────┘
```

## 2. Key Architectural Decisions
- **ADR-001 (Dual Genuine Dataset Strategy)**: Use `cardekho_dataset.csv` (15,411 Indian used cars, Apache-2.0 mirror) as the **primary** ML benchmark (`core`), and `car_details_v4.csv` (2,059 Indian used cars, MIT mirror) as the **supplementary** owner/city/drivetrain dataset (`v4`). Never fabricate `owner` or `location` on the 15K dataset; train clean, separate pipelines for each dataset scope!
- **ADR-002 (Leakage-Free Preprocessing via `Pipeline` + `ColumnTransformer`)**: All imputation, scaling, and `OneHotEncoder(handle_unknown="ignore")` live inside the scikit-learn `Pipeline`, fit strictly on the training split (80%) and evaluated on the identical held-out test split (20%) across all models.
- **ADR-003 (Zero-Budget Real Image Intelligence)**: Query Wikimedia Commons MediaWiki Action API (`commons.wikimedia.org/w/api.php`) directly with a compliant `User-Agent`, filter strictly to photographic raster formats (`jpeg`/`png`/`webp`, excluding logos/SVGs/icons/diagrams), extract author, licence name, licence URL, and file page URL, cache results in SQLite, and attach an honest match-level label (`exact_model`, `brand_model`, `generation_match`, or `unavailable_fallback`).
- **ADR-004 (SQLite Persistence)**: Zero-config, local, reliable SQLite with parameterized queries only (`?` placeholders) for prediction history, saved vehicles, cached image metadata, and user feedback.
- **ADR-005 (FastAPI + Next.js App Router)**: Clean separation of ML/API backend and TypeScript responsive UI with strict Pydantic validation and typed API client.
- **ADR-006 (ReportLab PDF Reports)**: Server-side PDF generation requiring zero headless browser overhead at runtime, producing crisp valuation reports with INR formatting, model comparison table, attribution notes, and honest disclaimers.

## 3. API Specification Summary
- `GET /api/health` — Backend health, loaded models status, dataset counts, DB status.
- `GET /api/vehicles/options` — Supported brands, models-by-brand, fuels, transmissions, seller types, owners (v4), cities (v4), year/km/engine/power/mileage ranges & defaults.
- `GET /api/vehicles` — Paginated, searchable, filterable catalog aggregated from real records (`search`, `brand`, `fuel`, `transmission`, `min_year`, `max_year`, `max_price`, `sort`, `page`, `limit`).
- `GET /api/vehicles/{slug}` — Full vehicle model summary, price range, spec ranges, real sample listings, depreciation series, matched images.
- `POST /api/vehicles/compare` — Side-by-side comparison of 2–3 vehicle slugs.
- `GET /api/vehicles/{slug}/images` — Real Wikimedia Commons images with attribution, licence, source URL, match quality.
- `POST /api/predict` — Run ML prediction (`dataset`: `"core"` or `"v4"`, `model_name`: `"best"` | `"linear_regression"` | `"decision_tree"` | `"random_forest"` | `"gradient_boosting"`), return estimate, all-model predictions, error band, grounded explanation, warnings/limitations, persisted `prediction_id`.
- `GET /api/models` — Full model evaluation comparison (MAE, RMSE, R², MAPE, CV scores, training times, actual-vs-predicted sample, residuals histogram, feature importances) for both `core` and `v4`.
- `GET /api/analytics/eda` — EDA summary, missing/duplicate audit, distributions, brand trends, age depreciation, fuel/transmission mix, correlation matrix, v4 owner/city analytics.
- `GET /api/history` / `DELETE /api/history/{id}` / `DELETE /api/history` — Prediction history CRUD.
- `GET /api/saved` / `POST /api/saved` / `DELETE /api/saved/{slug}` — Saved vehicles CRUD.
- `POST /api/feedback` / `GET /api/feedback` — Submit & view prediction feedback.
- `GET /api/reports/prediction/{id}.pdf` — Downloadable PDF valuation report.

## 4. Database Schema (SQLite)
- `predictions`: `id`, `created_at`, `dataset_scope`, `brand`, `model`, `year`, `vehicle_age`, `km_driven`, `fuel_type`, `transmission_type`, `seller_type`, `owner`, `location`, `mileage`, `engine`, `max_power`, `seats`, `selected_model`, `predicted_price`, `lower_estimate`, `upper_estimate`, `all_models_json`, `explanation_json`, `warnings_json`.
- `saved_vehicles`: `slug` (PK), `brand`, `model`, `created_at`, `notes`.
- `image_cache`: `cache_key` (PK), `brand`, `model`, `year`, `match_level`, `images_json`, `fetched_at`, `expires_at`, `status`.
- `feedback`: `id`, `prediction_id` (FK nullable), `rating`, `comment`, `created_at`.

## 5. Security & Testing Strategy
- **Security**: Pydantic strict bounds, parameterized SQLite queries, explicit CORS allowlist, security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), safe PDF text escaping, no `eval`/`pickle.load` on untrusted data, no committed secrets, sanitized image URLs (`https://` only).
- **Testing**:
  - `tests/test_ml_pipeline.py`: Raw/processed separation, no NaN leakage, deterministic split, Linear Regression & Decision Tree & RF & GB metrics sanity, unseen category handling.
  - `tests/test_api.py`: Every endpoint happy path + 422 validation + 404 handling + persistence.
  - `tests/test_images.py`: License/author parsing, SVG exclusion, fallback honesty.
  - `tests/test_security.py`: SQLi payload resistance, XSS escaping, CORS & security headers, invalid ranges.
  - `tests/e2e/test_browser_qa.py`: Real Chromium Playwright tests across desktop (1440×900), tablet (768×1024), mobile (390×844) + small mobile (360×640), capturing screenshots and verifying zero console/page errors!
