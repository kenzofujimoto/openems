"""Public entry points must follow the project name and stay usable under a Pages prefix."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_public_addresses():
    config = (ROOT / "mkdocs.yml").read_text(encoding="utf8").splitlines()
    assert "site_url: https://kenzofujimoto.github.io/openems/" in config
    assert "repo_url: https://github.com/kenzofujimoto/openems" in config
    for filename in ["README.md", "README.pt-BR.md", ".github/workflows/ci.yml"]:
        text = (ROOT / filename).read_text(encoding="utf8")
        assert "kenzofujimoto/openems-server" not in text
        assert "github.io/openems-server" not in text


def test_product_entry():
    page = ROOT / "docs/manual/product/index.html"
    html = page.read_text(encoding="utf8")
    for asset in ("../brand/pulse.svg", "../images/en/overview.png", "product.css"):
        assert asset in html
        assert (page.parent / asset).is_file()
    assert "prefers-reduced-motion" in page.with_name("product.css").read_text(encoding="utf8")
    for readme in ("README.md", "README.pt-BR.md"):
        assert "github.io/openems/product/" in (ROOT / readme).read_text(encoding="utf8")

def test_console_quickstart_uses_cloned_directory():
    text = (ROOT / "README.md").read_text(encoding="utf8")
    assert "git clone https://github.com/kenzofujimoto/openems.git\ncd openems/web" in text


def test_console_walkthrough_is_local_and_accessible():
    product = ROOT / "docs/manual/product"
    html = (product / "index.html").read_text(encoding="utf8")
    assert '<iframe src="console/"' in html and 'title="OpenEMS' in html
    assert "Explore freely" in html and "Pause motion" not in html
    script = (product / "product.js").read_text(encoding="utf8")
    assert "localhost" not in html + script and "/panel/" not in script
    assert "prefers-reduced-motion" in script and "pointerdown" in script
    demo = (ROOT / "web/demo/index.html").read_text(encoding="utf8")
    assert "connect-src 'none'" in demo and "form-action 'none'" in demo


def test_pages_builds_a_separate_demo_after_generating_the_manual():
    workflow = (ROOT / ".github/workflows/manual.yml").read_text(encoding="utf8")
    demo = workflow.index("npm --prefix web run build:demo")
    assert workflow.index("mkdocs build") < demo < workflow.index("upload-pages-artifact")
    assert "web/**" in workflow
    config = (ROOT / "web/vite.demo.config.ts").read_text(encoding="utf8")
    assert "/openems/product/console/" in config and "site/product/console" in config
    assert "panel_dist" not in config
