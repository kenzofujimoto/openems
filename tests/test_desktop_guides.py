"""Check the lab runbooks against the desktop service contracts without installing packages."""

import re
from pathlib import Path

import pytest

from docs.guide_routes import SLUGS

ROOT = Path(__file__).resolve().parents[1]
GUIDE = ROOT / "docs" / "manual"


@pytest.mark.parametrize("platform", ["linux", "macos"])
def test_desktop_guides_are_reachable_in_both_editions(platform):
    assert SLUGS.get(platform) == f"install-{platform}"
    nav = (ROOT / "mkdocs.yml").read_text(encoding="utf-8")
    for lang, readme in (("en/", "README.md"), ("", "README.pt-BR.md")):
        page = f"{lang}{platform}.md"
        assert f": {page}\n" in nav
        assert f"](docs/manual/{page})" in (ROOT / readme).read_text(encoding="utf-8")
        assert f"](manual/{page})" in (ROOT / "docs" / readme).read_text(encoding="utf-8")
        for entry in ("index.md", "releases.md"):
            assert f"]({platform}.md)" in (GUIDE / lang / entry).read_text(encoding="utf-8")


@pytest.mark.parametrize("edition", [GUIDE, GUIDE / "en"])
@pytest.mark.parametrize("platform", ["linux", "macos"])
def test_configuration_precedes_activation_and_keeps_secrets_out_of_arguments(edition, platform):
    text = (edition / f"{platform}.md").read_text(encoding="utf-8")
    examples = "\n".join(re.findall(r"```bash\n(.*?)```", text, re.DOTALL))
    assert "OPENEMS_INVITATION" in examples and "--invitation" not in examples
    assert "--allow-insecure-http" not in examples
    assert "--config-path /etc/openems/agent.json" in examples
    assert "--state-path /var/lib/openems/state.json" in examples
    if platform == "linux":
        assert examples.index("openems-agent configure") < examples.index("systemctl enable --now")
        assert "--dns-filter" in examples
        for backend in ("systemd-resolved", "USBGuard", "fapolicyd"):
            assert backend in text
        assert "systemctl stop openems-agent.service" in examples
    else:
        assert examples.index("pkgutil --check-signature") < examples.index("installer -pkg")
        assert examples.index("openems-agent configure") < examples.index("launchctl bootstrap")
        assert examples.index("launchctl bootout") < examples.index("cleanup-hosts --config")
        assert "--dns-filter" not in examples
        assert "Network Extension" in text and "Endpoint Security" in text
