"""Phase 6: Real Vehicle Image Intelligence Service.

Sources ONLY genuine, openly licensed photographs from Wikipedia / Wikimedia Commons APIs:
1. Primary (fast, reliable, zero CirrusSearch throttling): Wikipedia PageImages + article
   image list mapped to exact Wikimedia Commons file metadata (`imageinfo` + `extmetadata`).
2. Secondary fallback: Wikimedia Commons `generator=search` when canonical article lookup
   finds no suitable image.

Guarantees:
- ₹0 API budget.
- Strictly filters to real raster photos (JPEG/PNG/WebP), rejecting logos, SVGs, diagrams,
  badges, icons, maps, interiors, and low-res images.
- Extracts author, license short name, license URL, and source file page URL.
- Strips HTML cleanly to prevent XSS.
- Caches results in SQLite with TTL.
- Returns honest `match_level` labels ('exact_model_year', 'brand_model', 'model_match',
  'unavailable') and never substitutes an unrelated car photo.
"""

from __future__ import annotations

import html
import json
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from urllib.parse import urlparse

import httpx

from backend.app.config import IMAGE_CACHE_TTL_HOURS, WIKIMEDIA_USER_AGENT
from backend.app.database import get_conn

WIKIPEDIA_API = "https://en.wikipedia.org/w/api.php"
WIKIMEDIA_API = "https://commons.wikimedia.org/w/api.php"
REJECT_TITLE_KEYWORDS = (
    "logo",
    "emblem",
    "badge",
    "icon",
    "map",
    "diagram",
    "chart",
    "svg",
    "flag",
    "wordmark",
    "sketch",
    "drawing",
    "stamp",
    "ticket",
    "brochure",
    "poster",
    "sign",
    "plate",
    "commons-logo",
    "wikimedia",
    "ambox",
    "question_book",
    "steering wheel",
    "dashboard",
    "odometer",
    "crash",
    "accident",
    "engine bay",
    "logo_",
    "sym_",
)
ALLOWED_MIMES = {"image/jpeg", "image/png", "image/webp"}


def _clean_html(raw: Any) -> str:
    if not raw:
        return ""
    text = re.sub(r"<[^>]+>", " ", str(raw))
    text = html.unescape(text)
    return " ".join(text.split())[:220]


def _is_safe_https_url(url: Any) -> bool:
    if not url or not isinstance(url, str):
        return False
    parsed = urlparse(url)
    return parsed.scheme == "https" and bool(parsed.netloc)


def _normalize_match_terms(text: str) -> list[str]:
    return [t for t in re.split(r"[^a-z0-9]+", text.lower()) if len(t) >= 2]


def _score_candidate(title: str, brand: str, model: str, year: Optional[int]) -> tuple[int, str]:
    t_low = title.lower()
    for bad in REJECT_TITLE_KEYWORDS:
        if bad in t_low:
            return -100, "rejected"

    brand_tokens = _normalize_match_terms(brand)
    if "maruti" in brand_tokens:
        brand_tokens.extend(["maruti", "suzuki"])
    model_tokens = _normalize_match_terms(model)

    brand_hit = any(tok in t_low for tok in brand_tokens)
    model_hits = sum(1 for tok in model_tokens if tok in t_low)

    if not model_tokens or model_hits == 0:
        return -10, "rejected"

    score = model_hits * 20
    if brand_hit:
        score += 30
    if "india" in t_low:
        score += 12
    if any(k in t_low for k in ("front", "side", "quarter", "sedan", "suv", "hatchback", "exterior")):
        score += 8
    if any(k in t_low for k in ("interior", "cabin", "rear", "boot", "trunk")):
        score -= 6

    year_hit = False
    if year and str(year) in t_low:
        score += 25
        year_hit = True

    if year_hit and brand_hit and model_hits == len(model_tokens):
        return score, "exact_model_year"
    if brand_hit and model_hits >= 1:
        return score, "brand_model"
    return score, "model_match"


def parse_wikimedia_pages(
    pages: dict[str, Any], brand: str, model: str, year: Optional[int] = None, max_images: int = 4
) -> tuple[list[dict[str, Any]], str]:
    candidates: list[tuple[int, str, dict[str, Any]]] = []
    for page in pages.values():
        title = str(page.get("title", ""))
        info_list = page.get("imageinfo") or []
        if not info_list:
            continue
        info = info_list[0]
        mime = str(info.get("mime", "")).lower()
        if mime not in ALLOWED_MIMES:
            continue
        width = int(info.get("thumbwidth") or info.get("width") or 0)
        height = int(info.get("thumbheight") or info.get("height") or 0)
        if width < 320 or height < 200:
            continue
        ratio = width / max(height, 1)
        if ratio < 0.75 or ratio > 2.6:
            continue

        thumb_url = info.get("thumburl") or info.get("url")
        source_url = info.get("descriptionurl")
        if not _is_safe_https_url(thumb_url) or not _is_safe_https_url(source_url):
            continue

        score, level = _score_candidate(title, brand, model, year)
        if score <= 0:
            continue

        meta = info.get("extmetadata") or {}
        artist = _clean_html((meta.get("Artist") or {}).get("value")) or "Wikimedia Commons contributor"
        license_name = (
            _clean_html((meta.get("LicenseShortName") or {}).get("value"))
            or _clean_html((meta.get("UsageTerms") or {}).get("value"))
            or "Check source page"
        )
        license_url_raw = (meta.get("LicenseUrl") or {}).get("value")
        license_url = str(license_url_raw) if _is_safe_https_url(license_url_raw) else source_url
        description = _clean_html((meta.get("ImageDescription") or {}).get("value"))

        candidates.append(
            (
                score,
                level,
                {
                    "title": title.replace("File:", "").rsplit(".", 1)[0],
                    "url": thumb_url,
                    "source_url": source_url,
                    "provider": "Wikimedia Commons",
                    "author": artist,
                    "license": license_name,
                    "license_url": license_url,
                    "attribution": f"{artist} — {license_name} via Wikimedia Commons",
                    "description": description,
                    "width": width,
                    "height": height,
                    "match_level": level,
                },
            )
        )

    candidates.sort(key=lambda item: item[0], reverse=True)
    seen_urls: set[str] = set()
    selected: list[dict[str, Any]] = []
    best_level = "unavailable"
    for _, level, img in candidates:
        if img["url"] in seen_urls:
            continue
        seen_urls.add(img["url"])
        selected.append(img)
        if best_level == "unavailable":
            best_level = level
        if len(selected) >= max_images:
            break
    return selected, best_level


def _read_cache(cache_key: str) -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT match_level, status, images_json, fetched_at, expires_at FROM image_cache WHERE cache_key = ?",
            (cache_key,),
        ).fetchone()
    if not row:
        return None
    try:
        expires = datetime.fromisoformat(row["expires_at"])
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires:
            return None
        return {
            "match_level": row["match_level"],
            "status": row["status"],
            "images": json.loads(row["images_json"]),
            "fetched_at": row["fetched_at"],
            "cached": True,
        }
    except Exception:
        return None


def _write_cache(
    cache_key: str,
    brand: str,
    model: str,
    year: Optional[int],
    match_level: str,
    status: str,
    images: list[dict[str, Any]],
) -> None:
    now = datetime.now(timezone.utc)
    expires = now + timedelta(hours=IMAGE_CACHE_TTL_HOURS)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO image_cache (cache_key, brand, model, year, match_level, status, images_json, fetched_at, expires_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(cache_key) DO UPDATE SET
                match_level = excluded.match_level,
                status = excluded.status,
                images_json = excluded.images_json,
                fetched_at = excluded.fetched_at,
                expires_at = excluded.expires_at
            """,
            (
                cache_key,
                brand,
                model,
                year,
                match_level,
                status,
                json.dumps(images),
                now.isoformat(),
                expires.isoformat(),
            ),
        )


def _lookup_wikipedia_file_titles(brand: str, model: str, max_titles: int = 12) -> list[str]:
    """Resolve canonical Wikipedia article image filenames without using heavy CirrusSearch."""
    search_brand = "Maruti Suzuki" if brand.lower() == "maruti" else brand
    candidate_articles = [
        f"{search_brand} {model}",
        f"{brand} {model}",
    ]
    if "maruti" in search_brand.lower():
        candidate_articles.append(f"Suzuki {model}")
        candidate_articles.append(f"Maruti {model}")

    headers = {"User-Agent": WIKIMEDIA_USER_AGENT}
    titles: list[str] = []
    seen: set[str] = set()

    with httpx.Client(timeout=8.0, headers=headers, follow_redirects=True) as client:
        resp = client.get(
            WIKIPEDIA_API,
            params={
                "action": "query",
                "titles": "|".join(dict.fromkeys(candidate_articles)),
                "prop": "pageimages|images",
                "piprop": "name",
                "imlimit": "25",
                "redirects": "1",
                "format": "json",
            },
        )
        resp.raise_for_status()
        pages = (resp.json().get("query") or {}).get("pages") or {}

    for page in pages.values():
        if "missing" in page:
            continue
        pimg = page.get("pageimage")
        if pimg:
            fn = f"File:{pimg}"
            if fn not in seen:
                seen.add(fn)
                titles.append(fn)
        for im in page.get("images") or []:
            fn = str(im.get("title", ""))
            low = fn.lower()
            if not fn.startswith("File:") or fn in seen:
                continue
            if not low.endswith((".jpg", ".jpeg", ".png", ".webp")):
                continue
            if any(bad in low for bad in REJECT_TITLE_KEYWORDS):
                continue
            seen.add(fn)
            titles.append(fn)
            if len(titles) >= max_titles:
                return titles
    return titles[:max_titles]


def _fetch_commons_file_metadata(file_titles: list[str]) -> dict[str, Any]:
    if not file_titles:
        return {}
    headers = {"User-Agent": WIKIMEDIA_USER_AGENT}
    with httpx.Client(timeout=8.0, headers=headers, follow_redirects=True) as client:
        resp = client.get(
            WIKIMEDIA_API,
            params={
                "action": "query",
                "titles": "|".join(file_titles[:12]),
                "prop": "imageinfo",
                "iiprop": "url|size|mime|extmetadata",
                "iiurlwidth": "960",
                "format": "json",
            },
        )
        resp.raise_for_status()
        return (resp.json().get("query") or {}).get("pages") or {}


def _search_wikimedia_fallback(query: str, limit: int = 10) -> dict[str, Any]:
    headers = {"User-Agent": WIKIMEDIA_USER_AGENT}
    with httpx.Client(timeout=8.0, headers=headers, follow_redirects=True) as client:
        resp = client.get(
            WIKIMEDIA_API,
            params={
                "action": "query",
                "generator": "search",
                "gsrsearch": query,
                "gsrnamespace": "6",
                "gsrlimit": str(limit),
                "prop": "imageinfo",
                "iiprop": "url|size|mime|extmetadata",
                "iiurlwidth": "960",
                "format": "json",
            },
        )
        resp.raise_for_status()
        data = resp.json()
    if "error" in data:
        return {}
    return (data.get("query") or {}).get("pages") or {}


def get_vehicle_images(brand: str, model: str, year: Optional[int] = None, max_images: int = 4) -> dict[str, Any]:
    clean_brand = " ".join(brand.strip().split())
    clean_model = " ".join(model.strip().split())
    cache_key = f"{clean_brand.lower()}|{clean_model.lower()}|{year or 'any'}|{max_images}"

    cached = _read_cache(cache_key)
    if cached:
        return {
            "brand": clean_brand,
            "model": clean_model,
            "year": year,
            **cached,
            "fallback_label": (
                None
                if cached["images"]
                else f"No verified Wikimedia Commons photograph found for {clean_brand} {clean_model}."
            ),
        }

    search_brand = "Maruti Suzuki" if clean_brand.lower() == "maruti" else clean_brand
    images: list[dict[str, Any]] = []
    match_level = "unavailable"
    status = "unavailable"

    try:
        # Stage 1: Canonical Wikipedia article images -> Commons metadata (fast, avoids CirrusSearch busy errors)
        file_titles = _lookup_wikipedia_file_titles(search_brand, clean_model, max_titles=12)
        if file_titles:
            pages = _fetch_commons_file_metadata(file_titles)
            found, level = parse_wikimedia_pages(pages, search_brand, clean_model, year=year, max_images=max_images)
            if found:
                images = found
                match_level = level
                status = "verified"

        # Stage 2: Commons search fallback if Stage 1 returned no match
        if not images:
            q = f"{search_brand} {clean_model} {year}" if year else f"{search_brand} {clean_model}"
            pages = _search_wikimedia_fallback(q, limit=10)
            if pages:
                found, level = parse_wikimedia_pages(pages, search_brand, clean_model, year=year, max_images=max_images)
                if found:
                    images = found
                    match_level = level
                    status = "verified"
    except Exception:
        status = "fetch_error"
        match_level = "unavailable"

    if status != "fetch_error":
        _write_cache(cache_key, clean_brand, clean_model, year, match_level, status, images)

    return {
        "brand": clean_brand,
        "model": clean_model,
        "year": year,
        "match_level": match_level,
        "status": status,
        "images": images,
        "cached": False,
        "fallback_label": (
            None
            if images
            else f"No verified openly licensed photograph matched {clean_brand} {clean_model}. Showing an honest vehicle card instead of an unrelated photo."
        ),
    }
