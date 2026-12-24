"""Keep the live MSI upgrade isolated to an empty hosted Windows runner."""

from pathlib import Path

import pytest


@pytest.mark.parametrize("runner,service,data", [
    ("self-hosted", False, False), ("github-hosted", True, False), ("github-hosted", False, True),
])
def test_upgrade_refuses_existing_installations_and_self_hosted_runners(runner, service, data):
    from tests.windows_upgrade import require_empty_runner

    with pytest.raises(RuntimeError):
        require_empty_runner(runner, service, data)
    require_empty_runner("github-hosted", False, False)


def test_upgrade_rejects_an_unverified_baseline(tmp_path):
    from tests.windows_upgrade import verify_baseline

    package = tmp_path / "old.msi"
    package.write_bytes(b"wrong package")
    with pytest.raises(ValueError, match="digest"):
        verify_baseline(package)


def test_upgrade_runs_before_the_standard_msi_tests():
    workflow = (Path(__file__).parents[1] / ".github/workflows/ci.yml").read_text(encoding="utf-8")
    assert workflow.index("tests/windows_upgrade.py") < workflow.index("Contract, service and MSI installation tests")
    assert "/releases/download/v1.0.0/openems-agent.msi" in workflow


def test_installer_diagnostics_never_copy_private_lines(tmp_path):
    from tests.windows_upgrade import failure_stage

    log = tmp_path / "msi.log"
    log.write_text("INVITATION=secret\nAction ended 10:00:00: PrepareAgentSetup. Return value 3.\n"
                   "Action ended 10:00:00: INSTALL. Return value 3.\n", encoding="utf-16")
    assert failure_stage(log) == "PrepareAgentSetup"
    log.write_text("INVITATION=secret\n", encoding="utf-16")
    assert failure_stage(log) == "unknown"
