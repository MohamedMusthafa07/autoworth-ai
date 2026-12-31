# Dataset Provenance & Licensing

All datasets in `data/raw/` are kept **strictly untouched** from their original downloaded form. All cleaning, deduplication, and feature engineering output to `data/processed/`.

## 1. Primary Dataset — `cardekho_core`
- **Files**: `cardekho_core_train_raw.csv` (12,328 rows) and `cardekho_core_test_raw.csv` (3,083 rows) — combined total **15,411 rows** (re-combined, deduplicated, and freshly split 80/20 inside `ml/preprocess.py` & `ml/train.py` to guarantee full reproducibility and zero leakage).
- **Source Mirror**: `https://github.com/BALAJIHARIDASAN/Cardekho_pricing_project`
- **Mirror Repository License**: Apache-2.0
- **Upstream Origin**: CarDekho.com India public used-car listings (Kaggle educational mirror).
- **Target**: `selling_price` (INR).
- **Features**: `car_name`, `brand`, `model`, `vehicle_age`, `km_driven`, `seller_type`, `fuel_type`, `transmission_type`, `mileage` (kmpl / km/kg), `engine` (cc), `max_power` (bhp), `seats`.

## 2. Supplementary Dataset — `cardekho_v4`
- **File**: `cardekho_v4_raw.csv` (**2,059 rows**).
- **Source Mirror**: `https://github.com/skills-cogrammar/C7-Lecture-Backpack`
- **Mirror Repository License**: MIT
- **Upstream Origin**: CarDekho.com India public used-car listings v4 (2010–2022, Kaggle educational mirror).
- **Target**: `Price` (INR).
- **Additional Features**: `Owner` (First/Second/Third/Fourth/4+/UnRegistered), `Location` (Indian cities), `Color`, `Drivetrain`, `Max Torque`, `Length`/`Width`/`Height`, `Fuel Tank Capacity`.

## 3. Licensing & Honest Usage Notice
While the GitHub mirror repositories carry Apache-2.0 and MIT licenses respectively, the underlying listing attributes originate from CarDekho.com public web data curated for educational data science research. AutoWorth AI uses these datasets strictly for educational/internship evaluation purposes (SAM AI Technologies — Task 1) and does not claim commercial ownership of the underlying listing records.
