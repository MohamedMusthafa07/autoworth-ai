"""Vehicle intelligence catalog service backed by cleaned CarDekho datasets."""

from __future__ import annotations

from functools import lru_cache
from typing import Any, Optional

import pandas as pd

from backend.app.config import CORE_CSV, V4_CSV


@lru_cache(maxsize=1)
def _load_core_df() -> pd.DataFrame:
    return pd.read_csv(CORE_CSV)


@lru_cache(maxsize=1)
def _load_v4_df() -> pd.DataFrame:
    return pd.read_csv(V4_CSV)


@lru_cache(maxsize=1)
def build_catalog() -> list[dict[str, Any]]:
    df = _load_core_df()
    rows: list[dict[str, Any]] = []
    for slug, g in df.groupby("slug", sort=True):
        first = g.iloc[0]
        rows.append(
            {
                "slug": str(slug),
                "brand": str(first["brand"]),
                "model": str(first["model"]),
                "car_name": f"{first['brand']} {first['model']}",
                "listings_count": int(len(g)),
                "median_price": round(float(g["selling_price"].median())),
                "min_price": int(g["selling_price"].min()),
                "max_price": int(g["selling_price"].max()),
                "year_min": int(g["estimated_year"].min()),
                "year_max": int(g["estimated_year"].max()),
                "avg_age": round(float(g["vehicle_age"].mean()), 1),
                "avg_km": round(float(g["km_driven"].mean())),
                "avg_mileage": round(float(g["mileage"].mean()), 1),
                "avg_engine": round(float(g["engine"].mean())),
                "avg_max_power": round(float(g["max_power"].mean()), 1),
                "seats": sorted(int(s) for s in g["seats"].unique().tolist()),
                "fuel_types": sorted(str(f) for f in g["fuel_type"].unique().tolist()),
                "transmissions": sorted(str(t) for t in g["transmission_type"].unique().tolist()),
                "seller_types": sorted(str(s) for s in g["seller_type"].unique().tolist()),
            }
        )
    rows.sort(key=lambda r: r["listings_count"], reverse=True)
    return rows


@lru_cache(maxsize=1)
def get_catalog_by_slug() -> dict[str, dict[str, Any]]:
    return {item["slug"]: item for item in build_catalog()}


def get_form_options() -> dict[str, Any]:
    core = _load_core_df()
    v4 = _load_v4_df()

    core_models_by_brand: dict[str, list[dict[str, Any]]] = {}
    for (brand, model), g in core.groupby(["brand", "model"], sort=True):
        core_models_by_brand.setdefault(str(brand), []).append(
            {
                "model": str(model),
                "slug": str(g["slug"].iloc[0]),
                "listings": int(len(g)),
                "default_mileage": round(float(g["mileage"].median()), 1),
                "default_engine": round(float(g["engine"].median())),
                "default_max_power": round(float(g["max_power"].median()), 1),
                "default_seats": int(round(float(g["seats"].median()))),
                "fuels": sorted(str(x) for x in g["fuel_type"].unique().tolist()),
                "transmissions": sorted(str(x) for x in g["transmission_type"].unique().tolist()),
                "year_min": int(g["estimated_year"].min()),
                "year_max": int(g["estimated_year"].max()),
            }
        )

    v4_models_by_brand: dict[str, list[dict[str, Any]]] = {}
    for (brand, model), g in v4.groupby(["brand", "model_short"], sort=True):
        v4_models_by_brand.setdefault(str(brand), []).append(
            {
                "model": str(model),
                "slug": str(g["slug"].iloc[0]),
                "listings": int(len(g)),
                "default_engine": round(float(g["engine"].dropna().median())) if g["engine"].notna().any() else 1197,
                "default_max_power": round(float(g["max_power"].dropna().median()), 1) if g["max_power"].notna().any() else 85.0,
                "default_torque": round(float(g["torque_nm"].dropna().median()), 1) if g["torque_nm"].notna().any() else 115.0,
                "default_seats": int(round(float(g["seats"].dropna().median()))) if g["seats"].notna().any() else 5,
                "default_fuel_tank": round(float(g["fuel_tank_capacity"].dropna().median()), 1) if g["fuel_tank_capacity"].notna().any() else 40.0,
                "fuels": sorted(str(x) for x in g["fuel_type"].unique().tolist()),
                "transmissions": sorted(str(x) for x in g["transmission_type"].unique().tolist()),
                "year_min": int(g["year"].min()),
                "year_max": int(g["year"].max()),
            }
        )

    return {
        "core": {
            "brands": sorted(core["brand"].unique().tolist()),
            "models_by_brand": core_models_by_brand,
            "fuel_types": sorted(core["fuel_type"].unique().tolist()),
            "transmission_types": sorted(core["transmission_type"].unique().tolist()),
            "seller_types": sorted(core["seller_type"].unique().tolist()),
            "year_range": [int(core["estimated_year"].min()), int(core["estimated_year"].max())],
            "km_range": [int(core["km_driven"].min()), int(core["km_driven"].max())],
            "total_records": int(len(core)),
        },
        "v4": {
            "brands": sorted(v4["brand"].unique().tolist()),
            "models_by_brand": v4_models_by_brand,
            "fuel_types": sorted(v4["fuel_type"].unique().tolist()),
            "transmission_types": sorted(v4["transmission_type"].unique().tolist()),
            "seller_types": sorted(v4["seller_type"].unique().tolist()),
            "owners": sorted(v4["owner"].unique().tolist()),
            "locations": sorted(v4["location"].value_counts().head(25).index.tolist()),
            "drivetrains": sorted(d for d in v4["drivetrain"].unique().tolist() if d != "Unknown"),
            "year_range": [int(v4["year"].min()), int(v4["year"].max())],
            "km_range": [int(v4["km_driven"].min()), int(v4["km_driven"].max())],
            "total_records": int(len(v4)),
        },
    }


def list_vehicles(
    search: str = "",
    brand: str = "",
    fuel: str = "",
    transmission: str = "",
    min_year: Optional[int] = None,
    max_year: Optional[int] = None,
    max_price: Optional[int] = None,
    sort: str = "popular",
    page: int = 1,
    limit: int = 12,
) -> dict[str, Any]:
    items = build_catalog()
    q = search.strip().lower()
    b = brand.strip().lower()
    f = fuel.strip().lower()
    t = transmission.strip().lower()

    filtered = []
    for item in items:
        if q and q not in item["car_name"].lower() and q not in item["brand"].lower() and q not in item["model"].lower():
            continue
        if b and item["brand"].lower() != b:
            continue
        if f and not any(fl.lower() == f for fl in item["fuel_types"]):
            continue
        if t and not any(tr.lower() == t for tr in item["transmissions"]):
            continue
        if min_year is not None and item["year_max"] < min_year:
            continue
        if max_year is not None and item["year_min"] > max_year:
            continue
        if max_price is not None and item["median_price"] > max_price:
            continue
        filtered.append(item)

    if sort == "price_asc":
        filtered.sort(key=lambda r: r["median_price"])
    elif sort == "price_desc":
        filtered.sort(key=lambda r: r["median_price"], reverse=True)
    elif sort == "name":
        filtered.sort(key=lambda r: r["car_name"])
    elif sort == "newest":
        filtered.sort(key=lambda r: r["year_max"], reverse=True)
    else:
        filtered.sort(key=lambda r: r["listings_count"], reverse=True)

    total = len(filtered)
    start = max(0, (page - 1) * limit)
    end = start + limit
    return {
        "items": filtered[start:end],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": max(1, (total + limit - 1) // limit),
    }


def get_vehicle_detail(slug: str) -> Optional[dict[str, Any]]:
    meta = get_catalog_by_slug().get(slug)
    if not meta:
        return None
    df = _load_core_df()
    sub = df[df["slug"] == slug].copy()

    # Depreciation trend by age
    dep = (
        sub.groupby("estimated_year", as_index=False)
        .agg(count=("selling_price", "count"), median_price=("selling_price", "median"))
        .sort_values("estimated_year")
    )
    depreciation_series = [
        {"year": int(r["estimated_year"]), "count": int(r["count"]), "median_price": round(float(r["median_price"]))}
        for _, r in dep.iterrows()
    ]

    # Sample genuine listings (up to 8 spread by price)
    sub_sorted = sub.sort_values("selling_price", ascending=False)
    sample_listings = [
        {
            "year": int(r["estimated_year"]),
            "vehicle_age": int(r["vehicle_age"]),
            "km_driven": int(r["km_driven"]),
            "fuel_type": str(r["fuel_type"]),
            "transmission_type": str(r["transmission_type"]),
            "seller_type": str(r["seller_type"]),
            "mileage": float(r["mileage"]),
            "engine": int(round(float(r["engine"]))),
            "max_power": float(r["max_power"]),
            "selling_price": int(r["selling_price"]),
        }
        for _, r in sub_sorted.head(8).iterrows()
    ]

    # Supplementary v4 insights if matched
    v4 = _load_v4_df()
    v4_sub = v4[(v4["brand"].str.lower() == meta["brand"].lower()) & (v4["model_short"].str.lower() == meta["model"].lower())]
    v4_info = None
    if len(v4_sub) > 0:
        v4_info = {
            "sample_count": int(len(v4_sub)),
            "owners_seen": sorted(str(x) for x in v4_sub["owner"].unique().tolist()),
            "cities_seen": sorted(str(x) for x in v4_sub["location"].value_counts().head(6).index.tolist()),
            "colors_seen": sorted(str(x) for x in v4_sub["color"].value_counts().head(5).index.tolist()),
            "drivetrains": sorted(str(x) for x in v4_sub["drivetrain"].unique().tolist() if x != "Unknown"),
        }

    return {
        **meta,
        "depreciation_series": depreciation_series,
        "sample_listings": sample_listings,
        "v4_supplement": v4_info,
    }
