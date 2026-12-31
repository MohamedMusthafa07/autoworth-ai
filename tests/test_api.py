"""API integration & security tests for AutoWorth AI FastAPI backend."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_health_and_security_headers(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["models_ready"] is True
    assert body["eda_ready"] is True
    assert body["database_ready"] is True
    # Security headers
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"


def test_options_and_catalog_search_and_sqli_safety(client):
    opt = client.get("/api/vehicles/options")
    assert opt.status_code == 200
    data = opt.json()
    assert len(data["core"]["brands"]) >= 15
    assert "Hyundai" in data["core"]["brands"]
    assert len(data["v4"]["owners"]) >= 3

    cat = client.get("/api/vehicles?search=Swift&limit=6")
    assert cat.status_code == 200
    assert cat.json()["total"] >= 1

    # SQL injection attempt must not crash or leak
    sqli = client.get("/api/vehicles?search=' OR 1=1; DROP TABLE predictions;--")
    assert sqli.status_code == 200
    assert sqli.json()["total"] == 0


def test_predict_core_and_v4_and_history_and_pdf_and_feedback(client):
    payload = {
        "dataset_scope": "core",
        "model_name": "best",
        "brand": "Maruti Suzuki",
        "model": "Swift",
        "year": 2018,
        "km_driven": 42000,
        "fuel_type": "Petrol",
        "transmission_type": "Manual",
        "seller_type": "Individual",
        "mileage": 21.2,
        "engine": 1197,
        "max_power": 82.0,
        "seats": 5,
        "save_to_history": True,
    }
    res = client.post("/api/predict", json=payload)
    assert res.status_code == 200
    pred = res.json()
    assert pred["predicted_price"] >= 150000
    assert pred["lower_estimate"] < pred["predicted_price"] < pred["upper_estimate"]
    assert len(pred["all_models"]) == 4
    keys = {m["key"] for m in pred["all_models"]}
    assert {"linear_regression", "decision_tree", "random_forest", "gradient_boosting"} == keys
    assert pred["prediction_id"] is not None
    pid = pred["prediction_id"]

    # v4 prediction with owner & city
    v4_payload = {
        **payload,
        "dataset_scope": "v4",
        "model_name": "decision_tree",
        "owner": "Second Owner",
        "location": "Pune",
        "drivetrain": "FWD",
    }
    res_v4 = client.post("/api/predict", json=v4_payload)
    assert res_v4.status_code == 200
    assert res_v4.json()["selected_model"] == "decision_tree"
    assert res_v4.json()["vehicle_summary"]["owner"] == "Second Owner"

    # PDF export check
    pdf = client.get(f"/api/reports/prediction/{pid}.pdf")
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF")

    # Feedback
    fb = client.post("/api/feedback", json={"prediction_id": pid, "rating": 5, "comment": "Spot-on range!"})
    assert fb.status_code == 201

    # History contains persisted prediction & clean up test entries
    hist = client.get("/api/history?limit=10")
    assert hist.status_code == 200
    ids = [h["id"] for h in hist.json()["items"]]
    assert pid in ids
    assert client.delete(f"/api/history/{pid}").status_code == 200
    assert client.delete(f"/api/history/{res_v4.json()['prediction_id']}").status_code == 200


def test_predict_unseen_and_invalid_inputs(client):
    # Invalid km_driven negative -> 422
    bad = client.post(
        "/api/predict",
        json={
            "brand": "Hyundai",
            "model": "i20",
            "year": 2019,
            "km_driven": -5000,
            "fuel_type": "Petrol",
            "transmission_type": "Manual",
        },
    )
    assert bad.status_code == 422

    # Unseen brand/model handled gracefully with honest warning
    unseen = client.post(
        "/api/predict",
        json={
            "brand": "Rivian",
            "model": "R1S",
            "year": 2024,
            "km_driven": 12000,
            "fuel_type": "Electric",
            "transmission_type": "Automatic",
            "save_to_history": False,
        },
    )
    assert unseen.status_code == 200
    u_data = unseen.json()
    assert len(u_data["warnings"]) >= 1
    assert any("outside" in w.lower() or "newer" in w.lower() for w in u_data["warnings"])


def test_saved_vehicles_crud_and_not_found(client):
    cat = client.get("/api/vehicles?limit=1").json()["items"]
    slug = cat[0]["slug"]
    assert client.post("/api/saved", json={"slug": slug, "notes": "Watching price"}).status_code == 201
    saved = client.get("/api/saved").json()["items"]
    assert any(s["slug"] == slug for s in saved)
    assert client.delete(f"/api/saved/{slug}").status_code == 200
    assert client.get("/api/vehicles/does-not-exist-xyz").status_code == 404
    assert client.post("/api/saved", json={"slug": "../etc/passwd"}).status_code == 422


def test_models_and_eda_endpoints(client):
    m = client.get("/api/models")
    assert m.status_code == 200
    assert "core" in m.json() and "v4" in m.json()
    e = client.get("/api/analytics/eda")
    assert e.status_code == 200
    assert e.json()["summary"]["total_clean_records"] >= 14000
