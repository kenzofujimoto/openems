"""Check the public entry points, community guidelines and localized delivery."""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def test_community_health_and_private_security_route():
    for path in ("CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "SECURITY.md", "ROADMAP.md",
                 "CHANGELOG.md", ".github/pull_request_template.md", ".github/CODEOWNERS"):
        assert read(path).strip(), path
    for form in ("bug", "feature", "documentation"):
        content = read(f".github/ISSUE_TEMPLATE/{form}.yml")
        assert "body:" in content and "required: true" in content
    assert "/security/advisories/new" in read(".github/ISSUE_TEMPLATE/config.yml")
    assert "draft" in read("CONTRIBUTING.md").lower()
    assert "Report a vulnerability" in read("SECURITY.md")


def test_readme_languages_and_repository_navigation():
    assert "endpoint management" in read("README.md").lower()
    assert "README.pt-BR.md" in read("README.md")
    assert "README.md" in read("README.pt-BR.md")
    for path in ("README.md", "README.pt-BR.md", "docs/README.md", "CONTRIBUTING.md", "ROADMAP.md"):
        for dest in re.findall(r"\]\(([^)# ]+)", read(path)):
            if "://" not in dest and not dest.startswith("mailto:"):
                assert (ROOT / path).parent.joinpath(dest).exists(), (path, dest)
    assert len(list(ROOT.glob("*.md"))) <= 12


def test_guide_navigation_and_shortcuts():
    template = read("docs/theme/main.html")
    for marker in ("lang=", "page.toc", "aria-current", "search", "alternate", "releases", "skip"):
        assert marker in template
    script = read("docs/manual/scripts/guide.js")
    assert "ctrlKey" in script and "metaKey" in script
    assert "innerHTML" not in script
    assert "docs/theme/" in read(".github/workflows/manual.yml")


def test_desktop_roadmap_has_distinct_release_gates_and_a_linked_decision():
    roadmap = read("ROADMAP.md")
    milestones = re.findall(r"^## (v[0-9]+\.[0-9]+\.[0-9]+) ", roadmap, re.MULTILINE)
    assert len(milestones) == len(set(milestones)) >= 5
    for block in re.split(r"^## v", roadmap, flags=re.MULTILINE)[1:]:
        assert "Release gate" in block and "- [ ]" in block
    decision = "docs/decisions/0001-desktop-platforms.md"
    assert f"]({decision})" in roadmap
    for platform in ("Windows", "Linux", "macOS"):
        assert platform in read(decision)
