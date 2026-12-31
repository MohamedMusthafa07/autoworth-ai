# Product Requirements Document (PRD) — AutoWorth AI

## 1. Overview
**AutoWorth AI** is a responsive, full-stack used-car valuation and market intelligence web application tailored to the **Indian automotive market (INR)**, built for **SAM AI Technologies — Internship Task 1 (Used Car Price Prediction)**.

## 2. Problem Statement
Buyers, sellers, and dealers in India face wide, opaque price variations across manufacturers, models, manufacturing years, fuel types, transmissions, odometer readings, ownership counts, and cities. AutoWorth AI replaces guesswork with transparent, reproducible machine-learning valuations backed by real Indian market data, verifiable evaluation metrics, and openly licensed vehicle photographs.

## 3. Target Users
- Individual used-car **sellers** seeking fair asking prices.
- Used-car **buyers** validating dealer/private quotes.
- **Dealers & evaluators** comparing multiple listings and model behavior.
- **Internship reviewers & recruiters** inspecting ML rigor, data hygiene, and full-stack craftsmanship.

## 4. Mandatory Internship Requirements (Non-Negotiable)
1. Collect a genuine Indian used-car dataset.
2. Clean missing, duplicate, and invalid values.
3. Encode categorical data properly (no leakage).
4. Train **Linear Regression**.
5. Train **Decision Tree Regression**.
6. Compare model performance fairly on the same held-out test set (MAE, RMSE, R², actual vs. predicted, residual analysis).
7. Predict selling prices for new user vehicle inputs.

## 5. Product Features
- **Vehicle Intelligence Catalog**: Search, filter, inspect specs, and browse manufacturers, models, fuel types, transmissions, and years with real Wikimedia Commons photos, attribution, and licence links.
- **Price Prediction Wizard**: Validated multi-step estimator supporting both core CarDekho (15,411-row) and supplementary v4 (2,059-row with ownership count, Indian city, drivetrain, color) pipelines.
- **Transparent Valuation Results**: Estimated INR price (formatted in Lakhs/Crores & exact ₹), selected model vs. all-model comparison, vehicle summary, confidence/error range (grounded in test MAE/RMSE), key feature factors, and honest dataset limitations.
- **ML Model Comparison Lab**: Side-by-side metrics for Linear Regression, Decision Tree Regression, Random Forest Regression, and Gradient Boosting Regression; Actual vs. Predicted scatter; Residual distribution; Feature importance; 5-fold cross-validation scores.
- **Dataset & EDA Analytics**: Missing values audit, duplicate removal report, price distribution, brand volume & median price, depreciation curve by age, fuel & transmission breakdown, correlation insights, and v4 ownership/city analysis.
- **Side-by-Side Vehicle Comparison**: Compare up to 3 vehicles across specs, market price range, median age/mileage, and real photography.
- **Prediction History & Saved Vehicles**: Persisted in SQLite across page reloads, with delete/export actions.
- **PDF Valuation Reports**: Downloadable professionally formatted PDF report generated via ReportLab with inputs, estimate, model metrics, and disclaimer.
- **Feedback & About**: Submit prediction usefulness feedback (persisted to SQLite) + comprehensive methodology, licences, and internship requirement checklist.

## 6. Explicit Non-Goals & Constraints
- **₹0 API budget**: No paid APIs (no OpenAI/Gemini/Apify/paid car valuation APIs).
- **No fabricated imagery**: Only real Wikimedia Commons photographs with attribution and licence metadata; honest fallback cards when unavailable.
- **No fabricated metrics or predictions**: Every metric and chart comes directly from evaluated scikit-learn pipelines on real data.
- **Honest limitations**: Clearly disclose dataset snapshot age, absence of physical condition/accident history/RTO taxes, and separation of `cardekho_core` vs `cardekho_v4` ownership/city features.
