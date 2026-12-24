"""Protect both editions of the operator guide from missing or misplaced pages."""

import re
from pathlib import Path

GUIDE = Path(__file__).resolve().parents[1] / "docs" / "manual"
ENGLISH = GUIDE / "en"


def test_english_and_portuguese_cover_the_same_tasks():
    pages = {page.name for page in GUIDE.glob("*.md")}
    assert {"index.md", "inventario.md", "personalizacao.md", "contribuicao.md"} <= pages
    assert {page.name for page in ENGLISH.glob("*.md")} == pages
    for name in pages:
        original = (GUIDE / name).read_text(encoding="utf-8")
        translated = (ENGLISH / name).read_text(encoding="utf-8")
        assert translated.splitlines()[0] != original.splitlines()[0], name
        assert re.findall(r"```(.*?)```", translated, re.S) == re.findall(
            r"```(.*?)```", original, re.S
        ), name


def test_links_and_images_stay_in_each_edition():
    for edition, other in ((GUIDE, ENGLISH), (ENGLISH, GUIDE)):
        pages = list(edition.glob("*.md"))
        assert pages, edition
        for page in pages:
            body = page.read_text(encoding="utf-8")
            for link in re.findall(r"\]\(([^)#]+)(?:#[^)]*)?\)", body):
                if link.startswith(("https://", "http://localhost:")):
                    continue
                target = (page.parent / link).resolve()
                assert target.is_file(), (page, link)
                if target.suffix == ".md":
                    assert target.parent == edition or target == other / page.name, (page, link)
                else:
                    images = GUIDE / "images"
                    assert target.parent == (images / "en" if edition == ENGLISH else images), (page, link)
