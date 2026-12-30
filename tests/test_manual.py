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
    required = {"overview", "devices", "groups", "web", "block", "review", "apps", "usb", "branding"}
    for edition, prefix in ((MANUAL, "images/"), (MANUAL / "en", "../images/en/")):
        assets = set()
        for page in edition.glob("*.md"):
            content = page.read_text(encoding="utf-8")
            for figure in re.findall(r"<figure[^>]*>(.*?)</figure>", content, re.DOTALL):
                image = re.search(r"!\[[^\]]+\]\(([^)]+)\)", figure)
                assert image and re.search(r"<figcaption>.+</figcaption>", figure), page
                assert image[1].startswith(prefix), page
                path = edition / image[1]
                assert path.read_bytes().startswith(b"\x89PNG\r\n\x1a\n"), path
                assets.add(path.stem)
        assert assets >= required, edition
    for name in required:
        image = MANUAL / "images" / f"{name}.png"
        assert image.read_bytes() != (image.parent / "en" / image.name).read_bytes(), name


def test_english_readme_shows_the_english_dashboard():
    assert "](docs/manual/images/en/overview.png)" in (ROOT / "README.md").read_text(encoding="utf-8")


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


def test_branding_walkthrough_illustrates_review_and_agent_compatibility():
    for edition, prefix, action in (
        (MANUAL, "images/", "Restaurar padrão OpenEMS"),
        (MANUAL / "en", "../images/en/", "Restore OpenEMS defaults"),
    ):
        guide = (edition / "personalizacao.md").read_text(encoding="utf-8")
        assert f"]({prefix}branding.png)" in guide and action in guide
        assert "block-page:v1" in guide and "1.0.0" in guide
        assert "feature/international-console" not in guide


def test_public_downloads_distinguish_windows_release_from_candidate():
    stable = "https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0"
    for path in (
        ROOT / "README.md",
        ROOT / "README.pt-BR.md",
        MANUAL / "releases.md",
        MANUAL / "en/releases.md",
        MANUAL / "product/index.html",
    ):
        text = path.read_text(encoding="utf-8")
        assert stable in text, path
        assert "1.1.2" in text, path
        assert not re.search(r"/releases/(?:download|tag)/v1\.1\.[23](?![-\w.])", text), path


def test_both_linux_guides_identify_the_rpm_lab_scope():
    for path in (MANUAL / "linux.md", MANUAL / "en/linux.md"):
        text = path.read_text(encoding="utf-8")
        for term in ("Fedora 44", "AlmaLinux 10.3", "SELinux", "/etc/hosts", "1.1.2"):
            assert term in text, (path, term)
