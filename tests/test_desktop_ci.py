"""Check native CI coverage and prevent it from becoming a release or installation job."""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def workflow() -> str:
    return (ROOT / ".github/workflows/desktop.yml").read_text(encoding="utf-8")


def test_pull_requests_build_the_actual_agent_on_three_native_hosts():
    ci = workflow()
    for token in ("pull_request:", "ubuntu-24.04", "macos-15-intel", 'runner: macos-15\n', "x86_64", "arm64",
                  "uname -m", "cargo test --locked", "cargo build --locked --release", "openems-agent --version"):
        assert token in ci
    assert "sparse-checkout" not in ci
    assert "fail-fast: false" in ci


def test_native_ci_inspects_both_linux_packages_and_the_macos_daemon():
    ci = workflow()
    for token in ("deploy/linux/build_package.py", "deb rpm", "dpkg-deb", "rpm -qp", "sha256sum",
                  "plutil -lint", "com.openems.agent.plist", 'lipo "$BIN/openems-agent" -verify_arch', "deploy/macos/build-package.sh"):
        assert token in ci
    assert "0.5.0" not in ci
    assert "openems-platform" in ci


def test_native_ci_is_read_only_and_has_no_release_credentials():
    ci = workflow()
    assert "permissions:\n  contents: read" in ci
    assert "persist-credentials: false" in ci
    actions = re.findall(r"uses:\s+(\S+)", ci)
    assert actions and all(re.fullmatch(r"actions/checkout@[0-9a-f]{40}", action) for action in actions)
    for forbidden in ("secrets.", "pull_request_target", ": write", "launchctl ", "productsign ", "codesign ",
                      "systemctl start", "dpkg -i", "rpm -i", "gh release"):
        assert forbidden not in ci


def test_native_tests_use_a_physical_temp_path_with_symlink_checks_enabled():
    ci = workflow()
    assert ci.index("pwd -P") < ci.index("export TMPDIR") < ci.index("cargo test --locked")
    assert "--skip" not in ci
