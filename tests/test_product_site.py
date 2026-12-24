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
