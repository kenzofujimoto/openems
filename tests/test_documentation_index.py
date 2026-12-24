"""Keep the repository guides and design history reachable after file moves."""
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1] / "docs"
INDEXES = [DOCS / "README.md", DOCS / "README.pt-BR.md"]


def guides():
    for path in DOCS.rglob("*.md"):
        if path.relative_to(DOCS).parts[0] not in {"manual", "theme"}:
            yield path


def local_links(path: Path):
    for destination in re.findall(r"\]\(([^)#\s]+)", path.read_text(encoding="utf-8")):
        if "://" not in destination and not destination.startswith("mailto:"):
            yield (path.parent / destination).resolve()


def test_guides_have_working_relative_links():
    for guide in guides():
        for target in local_links(guide):
            assert target.is_relative_to(DOCS.parent) and target.exists(), (guide, target)


def test_both_indexes_cover_guides_and_archives():
    for index in INDEXES:
        links = set(local_links(index))
        assert DOCS / "manual/index.md" in links
        assert DOCS / "history/plans/roadmap-v2.md" in links
        assert not set(guides()).difference(links, {index})
