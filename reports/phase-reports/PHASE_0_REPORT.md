# Phase 0 — Research, Spec-Driven Planning & Acceptance Criteria

**Status**: PASS
**Date**: 2026-12-26

## 1. Environment Findings
- OS: Linux (Ubuntu 24.04)
- Python: `3.12.16` (FastAPI `0.163.2`, Uvicorn `0.54.0`, Pydantic `2.14.3`, Pillow `13.0.0`, Playwright `1.65.2` pre-installed)
- Node.js: `v22.23.5`, npm: `12.2.2`
- Git: `2.56.1`, GitHub CLI: `gh 2.103.3` (authenticated as `MohamedMusthafa07`)
- Existing GitHub repositories checked: no `autoworth-ai` repo exists yet (no conflict).

## 2. Dataset Research Findings
1. **Primary Dataset (`cardekho_core`)**: `cardekho_dataset.csv` from `BALAJIHARIDASAN/Cardekho_pricing_project` (Apache-2.0 mirror repo) — 15,411 Indian used-car records across `train` (12,328) + `test` (3,083). Columns: `car_name`, `brand`, `model`, `vehicle_age`, `km_driven`, `seller_type`, `fuel_type`, `transmission_type`, `mileage`, `engine`, `max_power`, `seats`, `selling_price`.
2. **Supplementary Dataset (`cardekho_v4`)**: `car_details_v4.csv` from `skills-cogrammar/C7-Lecture-Backpack` (MIT mirror repo) — 2,059 Indian used-car records (2010–2022) adding `Owner`, `Location` (Indian cities), `Color`, `Drivetrain`, `Max Torque`, dimensions, and `Fuel Tank Capacity`.
3. **Provenance Caveat**: Upstream listing attributes originate from CarDekho.com public India datasets (widely mirrored on Kaggle for educational ML use). Both mirrors carry open-source repo licenses (Apache-2.0 / MIT), documented transparently. Commercial redistribution is outside the scope of this internship project.

## 3. Image Source Research Findings
- **Wikimedia Commons MediaWiki Action API** (`https://commons.wikimedia.org/w/api.php`) tested live and verified working with `₹0` API cost, returning real photographs of Indian vehicles (e.g., `File:Maruti Suzuki Swift LXi.jpg`).
- `prop=imageinfo&iiprop=url|extmetadata|size|mime` provides direct thumbnail URL, author (`Artist`), license (`LicenseShortName`, `LicenseUrl`), and file description URL for compliant attribution.

## 4. Phase Gate Assessment
- Existing environment inspected: YES
- Genuine datasets verified live: YES
- Free real image API verified live: YES
- OpenSpec SDD artifacts created: YES
- Mandatory internship requirements mapped: YES
- Unresolved P0/P1 blockers: NONE

**Decision**: PASS → Proceed to Phase 1 (Environment & Foundation) & Phase 2 (Dataset Collection & Preprocessing).
