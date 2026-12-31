"""Phase 11: Real-User Browser QA & Responsive Audit via Playwright Chromium.

Tests the live running FastAPI backend (port 8000) and Next.js production app (port 3000)
across Desktop (1440x900), Tablet (768x1024), Mobile (390x844), and Small Mobile (360x640).
Captures screenshots in reports/screenshots/ and asserts zero uncaught JS errors,
zero broken core routes, real ML prediction persistence, real Wikimedia photos,
and zero horizontal overflow.
"""

from __future__ import annotations

import json
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:3000"
SCREENSHOT_DIR = Path(__file__).resolve().parent.parent.parent / "reports" / "screenshots"


def run_qa() -> dict:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    report: dict = {
        "scenarios": {},
        "console_errors": [],
        "page_errors": [],
        "failed_api_requests": [],
        "broken_images": [],
        "responsive_overflow": [],
        "screenshots": [],
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        page.on("console", lambda msg: report["console_errors"].append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: report["page_errors"].append(str(err)))
        page.on(
            "response",
            lambda res: report["failed_api_requests"].append(f"{res.status} {res.url}")
            if ("localhost:8000" in res.url and res.status >= 400 and "does-not-exist" not in res.url)
            else None,
        )

        metrics = json.loads((Path(__file__).resolve().parent.parent.parent / "ml" / "artifacts" / "metrics.json").read_text(encoding="utf-8"))
        core_best_r2 = f"{metrics['core']['models'][metrics['core']['best_model']]['test_metrics']['r2']:.4f}"
        core_lr_r2 = f"{metrics['core']['models']['linear_regression']['test_metrics']['r2']:.4f}"
        core_dt_r2 = f"{metrics['core']['models']['decision_tree']['test_metrics']['r2']:.4f}"
        v4_best_r2 = f"{metrics['v4']['models'][metrics['v4']['best_model']]['test_metrics']['r2']:.4f}"

        # Scenario 1: First visit — Landing Page
        page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
        page.wait_for_selector("h1", timeout=10000)
        page.wait_for_timeout(1800)  # allow live stats & real images to paint
        hero_text = page.inner_text("h1")
        assert "India" in hero_text, f"Unexpected hero text: {hero_text}"
        body_text = page.inner_text("body")
        assert "15,240" in body_text, "Live cleaned listing count not rendered on landing page"
        assert core_best_r2 in body_text, f"Live best R² ({core_best_r2}) not rendered on landing page"
        shot = str(SCREENSHOT_DIR / "01_landing_desktop.png")
        page.screenshot(path=shot, full_page=True)
        report["screenshots"].append(shot)

        # Inspect real images on landing page
        imgs = page.evaluate(
            """() => Array.from(document.querySelectorAll('img')).map(i => ({
                src: i.src,
                complete: i.complete,
                naturalWidth: i.naturalWidth,
                alt: i.alt
            }))"""
        )
        loaded_count = sum(1 for im in imgs if im["naturalWidth"] > 0)
        for im in imgs:
            if im["complete"] and im["naturalWidth"] == 0:
                report["broken_images"].append(im["src"])
        report["scenarios"]["landing_first_visit"] = {
            "passed": loaded_count >= 1,
            "images_total": len(imgs),
            "images_loaded": loaded_count,
        }

        # Scenario 2: Valid prediction & persistence
        page.click("#hero-estimate-btn")
        page.wait_for_url("**/predict", timeout=10000)
        page.wait_for_selector("#predict-submit-btn:not([disabled])", timeout=15000)
        page.fill("#pred-year", "2018")
        page.fill("#pred-km", "42000")
        page.click("#predict-submit-btn")
        page.wait_for_selector("#predicted-price-value", timeout=15000)
        price_val = page.inner_text("#predicted-price-value")
        assert "₹" in price_val, f"Price not formatted in INR: {price_val}"
        pdf_href = page.get_attribute("#download-pdf-btn", "href")
        assert pdf_href and pdf_href.endswith(".pdf"), f"Missing PDF link: {pdf_href}"
        page.wait_for_timeout(1200)
        shot = str(SCREENSHOT_DIR / "02_predict_result_desktop.png")
        page.screenshot(path=shot, full_page=True)
        report["screenshots"].append(shot)
        report["scenarios"]["prediction_valid"] = {"passed": True, "displayed_price": price_val, "pdf_url": pdf_href}

        # Scenario 3: v4 Owner & City + Unseen car warning
        page.click("#scope-v4-btn")
        page.wait_for_timeout(500)
        page.click("#toggle-custom-vehicle")
        page.fill("#pred-brand", "Rivian")
        page.fill("#pred-model", "R1S")
        page.fill("#pred-year", "2024")
        page.select_option("#pred-algorithm", "decision_tree")
        page.click("#predict-submit-btn")
        page.wait_for_selector("#prediction-results", timeout=15000)
        unseen_text = page.inner_text("#prediction-results")
        assert "outside" in unseen_text.lower() or "newer" in unseen_text.lower(), "Missing honest warning for unseen car"
        report["scenarios"]["prediction_v4_and_unseen"] = {"passed": True, "warning_shown": True}

        # Scenario 4: Model comparison page
        page.goto(f"{BASE_URL}/models", wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(1200)
        models_text = page.inner_text("body")
        assert "Linear Regression" in models_text and "Decision Tree Regression" in models_text
        assert core_lr_r2 in models_text and core_dt_r2 in models_text and core_best_r2 in models_text
        shot = str(SCREENSHOT_DIR / "03_models_desktop.png")
        page.screenshot(path=shot, full_page=True)
        report["screenshots"].append(shot)
        # Switch to v4 tab
        page.click("#models-scope-v4")
        page.wait_for_timeout(600)
        assert v4_best_r2 in page.inner_text("body")
        report["scenarios"]["models_comparison"] = {"passed": True}

        # Scenario 5: Vehicles Catalog & Detail with Real Photo Attribution
        page.goto(f"{BASE_URL}/vehicles", wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(1500)
        page.fill("#catalog-search", "Creta")
        page.wait_for_timeout(1200)
        assert "Creta" in page.inner_text("body")
        shot = str(SCREENSHOT_DIR / "04_vehicles_desktop.png")
        page.screenshot(path=shot, full_page=True)
        report["screenshots"].append(shot)
        page.goto(f"{BASE_URL}/vehicles/hyundai-creta", wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(1200)
        detail_text = page.inner_text("body")
        assert "Image Attribution" in detail_text or "Wikimedia Commons" in detail_text
        report["scenarios"]["vehicles_and_photos"] = {"passed": True}

        # Scenario 6: Analytics & Compare & History persistence & About
        page.goto(f"{BASE_URL}/analytics", wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(1200)
        assert "Age Depreciation Curve" in page.inner_text("body")
        shot = str(SCREENSHOT_DIR / "05_analytics_desktop.png")
        page.screenshot(path=shot, full_page=True)
        report["screenshots"].append(shot)

        page.goto(f"{BASE_URL}/compare", wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(1500)
        assert "Median Price" in page.inner_text("body")

        page.goto(f"{BASE_URL}/history", wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(800)
        hist_text = page.inner_text("body")
        assert "Maruti Suzuki Swift" in hist_text, "Persisted prediction not shown after navigation to /history"
        page.reload(wait_until="networkidle")
        assert "Maruti Suzuki Swift" in page.inner_text("body"), "Persisted prediction lost after reload"
        report["scenarios"]["history_persistence"] = {"passed": True}

        page.goto(f"{BASE_URL}/about", wait_until="networkidle", timeout=20000)
        assert "SAM AI Technologies" in page.inner_text("body")
        report["scenarios"]["analytics_compare_about"] = {"passed": True}

        # Clean up test history rows created during E2E QA
        page.evaluate("fetch('http://localhost:8000/api/history', { method: 'DELETE' })")

        # Scenario 7: Responsive overflow checks across 4 viewports
        viewports = [
            ("desktop", 1440, 900),
            ("tablet", 768, 1024),
            ("mobile", 390, 844),
            ("small_mobile", 360, 640),
        ]
        for label, vw, vh in viewports:
            page.set_viewport_size({"width": vw, "height": vh})
            for route in ["/", "/predict", "/models", "/vehicles"]:
                page.goto(f"{BASE_URL}{route}", wait_until="networkidle", timeout=20000)
                page.wait_for_timeout(600)
                overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                if overflow > 2:
                    report["responsive_overflow"].append(f"{label} ({vw}x{vh}) {route}: +{overflow}px")
            if label == "mobile":
                page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=20000)
                page.wait_for_timeout(800)
                shot = str(SCREENSHOT_DIR / "06_landing_mobile.png")
                page.screenshot(path=shot, full_page=True)
                report["screenshots"].append(shot)
                # Test mobile menu drawer button
                page.click("#mobile-menu-toggle")
                page.wait_for_timeout(250)
                assert page.locator("header div.lg\\:hidden a", has_text="ML Models").is_visible()

        report["scenarios"]["responsive_audit"] = {"passed": len(report["responsive_overflow"]) == 0}
        browser.close()

    return report


if __name__ == "__main__":
    res = run_qa()
    print(json.dumps(res, indent=2))
    out_path = SCREENSHOT_DIR.parent / "browser_qa_report.json"
    out_path.write_text(json.dumps(res, indent=2), encoding="utf-8")
    # Strict pass/fail exit code
    ok = (
        len(res["page_errors"]) == 0
        and len(res["failed_api_requests"]) == 0
        and len(res["responsive_overflow"]) == 0
        and all(s["passed"] for s in res["scenarios"].values())
    )
    raise SystemExit(0 if ok else 1)
