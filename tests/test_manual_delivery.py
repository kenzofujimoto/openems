"""Publish only the public guide and prevent privileged deployment on pull requests."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_manual_build_and_deployment_are_separate():
    workflow = (ROOT / ".github/workflows/manual.yml").read_text(encoding="utf-8")
    build, deploy = workflow.split("\n  deploy:", 1)
    assert "pull_request:" in build
    assert "mkdocs build --strict" in build
    assert "path: site" in build
    assert "pages: write" not in build and "id-token: write" not in build
    assert "github.ref == 'refs/heads/main'" in deploy
    assert "github.event_name == 'push'" in deploy
    assert "needs: build" in deploy
    assert "environment:" in deploy and "github-pages" in deploy
    assert "actions/deploy-pages@" in deploy
    assert "docs_dir: docs/manual" in (ROOT / "mkdocs.yml").read_text(encoding="utf-8")
