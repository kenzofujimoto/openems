"""Keep the public operator manual self-contained and its examples reproducible."""

import csv
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANUAL = ROOT / "docs" / "manual"


def test_pages_are_listed_and_keep_local_links_inside_the_manual():
    config = (ROOT / "mkdocs.yml").read_text(encoding="utf-8")
    assert "docs_dir: docs/manual" in config.splitlines()
    pages = set(MANUAL.rglob("*.md"))
    assert MANUAL / "index.md" in pages
    assert {page.relative_to(MANUAL).as_posix() for page in pages} == set(
        re.findall(r": ([\w/-]+\.md)$", config, re.MULTILINE)
    )
    for page in pages:
        content = page.read_text(encoding="utf-8")
        assert len(re.findall(r"^# .+", content, re.MULTILINE)) == 1, page
        for link in re.findall(r"\]\(([^)#]+\.md)(?:#[^)]*)?\)", content):
            if not link.startswith("https://"):
                assert (page.parent / link).resolve() in pages, (page, link)


def test_public_assets_have_descriptions_and_printable_captions():
    assets = set()
    for page in MANUAL.rglob("*.md"):
        content = page.read_text(encoding="utf-8")
        for figure in re.findall(r"<figure[^>]*>(.*?)</figure>", content, re.DOTALL):
            image = re.search(r"!\[[^\]]+\]\((?:\.\./)?images/([\w-]+)\.png\)", figure)
            assert image and re.search(r"<figcaption>.+</figcaption>", figure), page
            assert (MANUAL / "images" / f"{image[1]}.png").read_bytes().startswith(b"\x89PNG\r\n\x1a\n")
            assets.add(image[1])
    assert assets >= {"overview", "devices", "groups", "web", "block", "review", "apps", "usb"}


def test_streaming_example_imports_base_domains_in_wildcard_mode():
    page = (MANUAL / "youtube.md").read_text(encoding="utf-8")
    sample = re.search(r"```csv\n(.*?)\n```", page, re.DOTALL)
    assert sample
    rows = list(csv.DictReader(sample[1].splitlines()))
    assert rows == [
        {"domain": domain, "type": "wildcard", "action": "allow"}
        for domain in ("youtube.com", "ytimg.com", "googlevideo.com")
    ]


def test_blocking_walkthrough_separates_hosts_from_dns_and_checks_restoration():
    walkthrough = (MANUAL / "youtube.md").read_text(encoding="utf-8")
    for step in ("Bloquear site", "youtube.com", "Chrome", "Firefox", "example.org", "Windows Sandbox", "hosts"):
        assert step in walkthrough
    categories = (MANUAL / "categorias.md").read_text(encoding="utf-8")
    for domain in ("www.ebay.com", "www.youtube.com", "steamcommunity.com", "store.steampowered.com"):
        assert domain in categories
