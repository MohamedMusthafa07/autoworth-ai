"""Tests for real car image intelligence parser, license extraction, XSS sanitization, and honesty."""

from __future__ import annotations

from backend.app.services.image_service import _clean_html, parse_wikimedia_pages


def test_html_sanitization_strips_tags():
    raw = '<a href="https://example.com">John <b>Doe</b></a> &amp; Co <script>alert(1)</script>'
    cleaned = _clean_html(raw)
    assert "<" not in cleaned and ">" not in cleaned
    assert "John Doe" in cleaned
    assert "&" in cleaned


def test_rejects_logos_svgs_and_extracts_attribution():
    pages = {
        "1": {
            "title": "File:Maruti Suzuki logo.svg",
            "imageinfo": [
                {
                    "mime": "image/svg+xml",
                    "width": 1000,
                    "height": 600,
                    "url": "https://upload.wikimedia.org/logo.svg",
                    "descriptionurl": "https://commons.wikimedia.org/wiki/File:Logo.svg",
                }
            ],
        },
        "2": {
            "title": "File:Maruti Suzuki Swift 2018 India front.jpg",
            "imageinfo": [
                {
                    "mime": "image/jpeg",
                    "thumbwidth": 960,
                    "thumbheight": 640,
                    "thumburl": "https://upload.wikimedia.org/wikipedia/commons/thumb/swift.jpg",
                    "descriptionurl": "https://commons.wikimedia.org/wiki/File:Maruti_Suzuki_Swift_2018.jpg",
                    "extmetadata": {
                        "Artist": {"value": '<a href="#">Photographer X</a>'},
                        "LicenseShortName": {"value": "CC BY-SA 4.0"},
                        "LicenseUrl": {"value": "https://creativecommons.org/licenses/by-sa/4.0"},
                    },
                }
            ],
        },
    }
    images, level = parse_wikimedia_pages(pages, "Maruti Suzuki", "Swift", year=2018, max_images=3)
    assert len(images) == 1
    assert level == "exact_model_year"
    assert images[0]["license"] == "CC BY-SA 4.0"
    assert images[0]["author"] == "Photographer X"
    assert "Wikimedia Commons" in images[0]["attribution"]


def test_unrelated_image_returns_unavailable():
    pages = {
        "1": {
            "title": "File:Honda City sedan Tokyo.jpg",
            "imageinfo": [
                {
                    "mime": "image/jpeg",
                    "thumbwidth": 960,
                    "thumbheight": 640,
                    "thumburl": "https://upload.wikimedia.org/city.jpg",
                    "descriptionurl": "https://commons.wikimedia.org/wiki/File:City.jpg",
                }
            ],
        }
    }
    images, level = parse_wikimedia_pages(pages, "Tata", "Nexon", year=2020)
    assert images == []
    assert level == "unavailable"
