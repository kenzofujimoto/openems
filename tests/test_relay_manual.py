"""Ensure both editions use local Relay assets, including offline fallback pages."""

import re
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1] / "docs"
MANUAL = DOCS / "manual"


def test_manual_wordmark_and_favicon_share_the_pulse_symbol():
    for template in ("main.html", "404.html"):
        html = (DOCS / "theme" / template).read_text(encoding="utf-8")
        assert re.search(r'<link rel="icon" [^>]*brand/pulse\.svg', html), template
        assert re.search(r'<img [^>]*brand/pulse\.svg[^>]*alt=""', html), template
        assert "shield.svg" not in html


def test_local_relay_fonts_and_motion_preferences():
    css = (MANUAL / "stylesheets/manual.css").read_text(encoding="utf-8")
    for font in ("public-sans", "familjen-grotesk"):
        asset = MANUAL / "brand" / f"{font}.woff2"
        assert f"../brand/{asset.name}" in css
        assert asset.read_bytes()[:4] == b"wOF2"
    assert "@media (prefers-reduced-motion: no-preference)" in css
    assert "../brand/pulse.svg" in css
    assert "fonts.googleapis.com" not in css


def test_guide_links_back_to_product_from_both_editions():
    html = (DOCS / "theme" / "main.html").read_text(encoding="utf-8")
    assert "'product/index.html'|url" in html
    assert "tr('Product','Produto')" in html
