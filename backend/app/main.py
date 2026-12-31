"""AutoWorth AI FastAPI application entrypoint."""

from __future__ import annotations

import json
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from backend.app.config import CORS_ORIGINS, EDA_JSON, METRICS_JSON, PREPROCESS_JSON
from backend.app.database import get_conn, init_db
from backend.app.schemas import CompareRequest, FeedbackRequest, PredictionRequest, SaveVehicleRequest
from backend.app.services.image_service import get_vehicle_images
from backend.app.services.prediction_service import predict_price
from backend.app.services.report_service import generate_prediction_pdf
from backend.app.services.vehicle_service import get_catalog_by_slug, get_form_options, get_vehicle_detail, list_vehicles


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="AutoWorth AI API",
    version="1.0.0",
    description="Used Car Price Prediction API for India (SAM AI Technologies — Internship Task 1).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


@app.get("/api/health")
def health_check():
    metrics_ok = METRICS_JSON.exists()
    eda_ok = EDA_JSON.exists()
    counts = {"predictions": 0, "saved_vehicles": 0, "cached_images": 0, "feedback": 0}
    try:
        with get_conn() as conn:
            counts["predictions"] = conn.execute("SELECT COUNT(*) FROM predictions").fetchone()[0]
            counts["saved_vehicles"] = conn.execute("SELECT COUNT(*) FROM saved_vehicles").fetchone()[0]
            counts["cached_images"] = conn.execute("SELECT COUNT(*) FROM image_cache").fetchone()[0]
            counts["feedback"] = conn.execute("SELECT COUNT(*) FROM feedback").fetchone()[0]
        db_ok = True
    except Exception:
        db_ok = False
    return {
        "status": "ok" if (metrics_ok and eda_ok and db_ok) else "degraded",
        "service": "autoworth-ai-backend",
        "version": "1.0.0",
        "models_ready": metrics_ok,
        "eda_ready": eda_ok,
        "database_ready": db_ok,
        "db_counts": counts,
    }


@app.get("/api/vehicles/options")
def vehicle_options():
    return get_form_options()


@app.get("/api/vehicles")
def vehicles_catalog(
    search: str = Query(default="", max_length=80),
    brand: str = Query(default="", max_length=60),
    fuel: str = Query(default="", max_length=30),
    transmission: str = Query(default="", max_length=30),
    min_year: Optional[int] = Query(default=None, ge=1995, le=2026),
    max_year: Optional[int] = Query(default=None, ge=1995, le=2026),
    max_price: Optional[int] = Query(default=None, ge=20000, le=50000000),
    sort: str = Query(default="popular", pattern="^(popular|price_asc|price_desc|name|newest)$"),
    page: int = Query(default=1, ge=1, le=500),
    limit: int = Query(default=12, ge=1, le=48),
):
    return list_vehicles(
        search=search,
        brand=brand,
        fuel=fuel,
        transmission=transmission,
        min_year=min_year,
        max_year=max_year,
        max_price=max_price,
        sort=sort,
        page=page,
        limit=limit,
    )


@app.get("/api/vehicles/{slug}")
def vehicle_detail(slug: str, include_images: bool = Query(default=True)):
    detail = get_vehicle_detail(slug)
    if not detail:
        raise HTTPException(status_code=404, detail="Vehicle not found in dataset catalog.")
    if include_images:
        detail["images_info"] = get_vehicle_images(detail["brand"], detail["model"], max_images=4)
    return detail


@app.get("/api/vehicles/{slug}/images")
def vehicle_images(slug: str, year: Optional[int] = Query(default=None, ge=1995, le=2026), max_images: int = Query(default=4, ge=1, le=6)):
    meta = get_catalog_by_slug().get(slug)
    if not meta:
        raise HTTPException(status_code=404, detail="Vehicle not found in catalog.")
    return get_vehicle_images(meta["brand"], meta["model"], year=year, max_images=max_images)


@app.get("/api/images/search")
def search_car_images(
    brand: str = Query(..., min_length=1, max_length=60),
    model: str = Query(..., min_length=1, max_length=80),
    year: Optional[int] = Query(default=None, ge=1995, le=2026),
    max_images: int = Query(default=3, ge=1, le=6),
):
    return get_vehicle_images(brand, model, year=year, max_images=max_images)


@app.post("/api/vehicles/compare")
def compare_vehicles(req: CompareRequest):
    results = []
    for slug in req.slugs:
        detail = get_vehicle_detail(slug)
        if not detail:
            raise HTTPException(status_code=404, detail=f"Vehicle '{slug}' not found.")
        detail["images_info"] = get_vehicle_images(detail["brand"], detail["model"], max_images=1)
        results.append(detail)
    return {"vehicles": results}


@app.post("/api/predict")
def create_prediction(req: PredictionRequest):
    try:
        return predict_price(req)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@app.get("/api/models")
def model_comparison():
    if not METRICS_JSON.exists():
        raise HTTPException(status_code=503, detail="Model metrics artifact not available.")
    return json.loads(METRICS_JSON.read_text(encoding="utf-8"))


@app.get("/api/analytics/eda")
def eda_analytics():
    if not EDA_JSON.exists():
        raise HTTPException(status_code=503, detail="EDA artifact not available.")
    return json.loads(EDA_JSON.read_text(encoding="utf-8"))


@app.get("/api/analytics/preprocessing")
def preprocessing_report():
    if not PREPROCESS_JSON.exists():
        raise HTTPException(status_code=503, detail="Preprocessing report not available.")
    return json.loads(PREPROCESS_JSON.read_text(encoding="utf-8"))


@app.get("/api/history")
def get_history(limit: int = Query(default=50, ge=1, le=200)):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM predictions ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
    items = []
    for r in rows:
        d = dict(r)
        d["all_models"] = json.loads(d.pop("all_models_json"))
        d["explanations"] = json.loads(d.pop("explanation_json"))
        d["warnings"] = json.loads(d.pop("warnings_json"))
        items.append(d)
    return {"items": items, "total": len(items)}


@app.delete("/api/history/{prediction_id}")
def delete_history_item(prediction_id: int):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM predictions WHERE id = ?", (prediction_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Prediction record not found.")
    return {"deleted": True, "id": prediction_id}


@app.delete("/api/history")
def clear_history():
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM predictions")
    return {"cleared": True, "deleted_count": cur.rowcount}


@app.get("/api/saved")
def get_saved_vehicles():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM saved_vehicles ORDER BY created_at DESC").fetchall()
    catalog = get_catalog_by_slug()
    items = []
    for r in rows:
        item = dict(r)
        if item["slug"] in catalog:
            item["vehicle"] = catalog[item["slug"]]
        items.append(item)
    return {"items": items, "total": len(items)}


@app.post("/api/saved", status_code=201)
def save_vehicle(req: SaveVehicleRequest):
    catalog = get_catalog_by_slug()
    if req.slug not in catalog:
        raise HTTPException(status_code=404, detail="Vehicle not found in catalog.")
    meta = catalog[req.slug]
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO saved_vehicles (slug, brand, model, created_at, notes)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(slug) DO UPDATE SET notes = excluded.notes
            """,
            (req.slug, meta["brand"], meta["model"], now, req.notes.strip()),
        )
    return {"saved": True, "slug": req.slug, "brand": meta["brand"], "model": meta["model"], "created_at": now}


@app.delete("/api/saved/{slug}")
def remove_saved_vehicle(slug: str):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM saved_vehicles WHERE slug = ?", (slug,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Saved vehicle not found.")
    return {"deleted": True, "slug": slug}


@app.post("/api/feedback", status_code=201)
def submit_feedback(req: FeedbackRequest):
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        if req.prediction_id is not None:
            exists = conn.execute("SELECT id FROM predictions WHERE id = ?", (req.prediction_id,)).fetchone()
            if not exists:
                raise HTTPException(status_code=404, detail="Referenced prediction not found.")
        cur = conn.execute(
            "INSERT INTO feedback (prediction_id, rating, comment, created_at) VALUES (?, ?, ?, ?)",
            (req.prediction_id, req.rating, req.comment.strip(), now),
        )
    return {"id": int(cur.lastrowid), "rating": req.rating, "created_at": now}


@app.get("/api/feedback")
def list_feedback(limit: int = Query(default=25, ge=1, le=100)):
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM feedback ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    return {"items": [dict(r) for r in rows]}


@app.get("/api/reports/prediction/{prediction_id}.pdf")
def export_prediction_pdf(prediction_id: int):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM predictions WHERE id = ?", (prediction_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Prediction record not found.")
    pdf_bytes = generate_prediction_pdf(dict(row))
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="autoworth-valuation-{prediction_id}.pdf"'},
    )


@app.exception_handler(Exception)
async def global_exception_handler(_request: Request, _exc: Exception):
    return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred."})
