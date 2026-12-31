# AutoWorth AI — Internship Submission Package

**Organization**: SAM AI Technologies  
**Assignment**: Task 1 — Used Car Price Prediction  
**Market**: India (INR)  
**API Budget**: ₹0  

## 1. Short Project Explanation Video Script (~2 Minutes)

- **[0:00–0:20] Hook & Problem**:
  "Hi everyone, I'm Mohamed Musthafa, and this is **AutoWorth AI** — my submission for SAM AI Technologies Internship Task 1: Used Car Price Prediction. Buying or selling a used car in India often relies on guesswork. AutoWorth AI turns 15,240+ real Indian CarDekho listings into transparent, reproducible machine-learning valuations."
- **[0:20–0:45] Data Hygiene & EDA**:
  "Starting from genuine raw CSV datasets kept untouched in `data/raw/`, the pipeline removes 167 duplicate records and invalid entries, engineers `power_per_liter` and `km_per_year`, and analyzes depreciation curves, brand dominance, and ownership/city effects from a supplementary 2,056-record CarDekho v4 dataset."
- **[0:45–1:15] Mandatory ML & Model Comparison**:
  "Inside the ML Evaluation Lab, all four algorithms run on the exact same stratified 80/20 split with zero leakage: mandatory **Linear Regression** (R² = 0.7709, MAE = ₹1.71L), mandatory **Decision Tree Regression** (R² = 0.8088, MAE = ₹1.13L), **Random Forest** (R² = 0.9191), and **Gradient Boosting** (winner with R² = 0.9266, RMSE = ₹2.14L)."
- **[1:15–1:40] Live Demo & Real Car Photography**:
  "Entering a 2018 Maruti Suzuki Swift Petrol Manual runs live inference across all four models, displays historical MAE error bands, grounded explanations, and honest limitations — alongside real Wikimedia Commons photographs with full licence attribution. Users can save vehicles, compare up to three cars, and download server-generated PDF valuation reports."
- **[1:40–2:00] Closing**:
  "Everything runs on a ₹0 API budget using Next.js, TypeScript, Tailwind CSS, FastAPI, SQLite, scikit-learn, and ReportLab — verified with Pytest and real Playwright browser QA across desktop and mobile. Thank you for watching!"

## 2. LinkedIn Announcement Draft

Excited to share **AutoWorth AI**, a full-stack Used Car Price Prediction platform built for the Indian market as part of my **SAM AI Technologies** internship (Task 1)!

Key highlights:
- Built end-to-end with **Spec-Driven Development (OpenSpec)** on a **₹0 API budget**
- Cleaned **15,240** core CarDekho India listings (+ **2,056** v4 listings with ownership & city insights) across **31 brands**
- Leakage-free **scikit-learn Pipelines** comparing:
  - Linear Regression (Mandatory): R² `0.7709` | MAE `₹1.71L`
  - Decision Tree Regression (Mandatory): R² `0.8088` | MAE `₹1.13L`
  - Random Forest Regression: R² `0.9191` | MAE `₹96.5K`
  - Gradient Boosting Regression: R² `0.9266` | MAE `₹97.8K`
- Live **Next.js + TypeScript + FastAPI + SQLite** app with real **Wikimedia Commons** photos & Creative Commons attribution, PDF valuation reports, side-by-side car comparison, and honest limitation notices
- Verified with **Pytest** integration/security tests and **Playwright** responsive browser QA

#MachineLearning #DataScience #FullStack #FastAPI #NextJS #Python #UsedCarPricePrediction #SAMAI

## 3. Internship Submission Checklist
- [x] Genuine Indian used-car dataset collected with documented provenance
- [x] Missing, duplicate, and invalid values cleaned (raw & processed separated)
- [x] Categorical data encoded via leak-free `ColumnTransformer` + `OneHotEncoder(handle_unknown="ignore")`
- [x] Linear Regression trained & evaluated
- [x] Decision Tree Regression trained & evaluated
- [x] Fair model comparison (MAE, RMSE, R², 5-fold CV, actual vs predicted, residuals)
- [x] Live price prediction UI & REST API for new vehicle inputs
- [x] Real Wikimedia Commons imagery with attribution & honest fallbacks
- [x] PDF reports, history persistence, vehicle comparison & EDA dashboard
- [x] Automated Pytest + real browser Playwright QA passed
- [x] Private GitHub repository prepared and verified
