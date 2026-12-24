"""Run explicitly on a disposable GitHub-hosted Windows runner, before other MSI tests."""

import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import socket
import time

from tests.test_agent_integration import live_server
from tests.test_native_agent import INVITATION, detail
from tests.test_native_msi import DATA_DIR, INSTALL_DIR, msiexec, sc

ROOT = Path(__file__).resolve().parents[1]
SITES = ("first.example.org", "second.example.org")
DEVICE = "msi-upgrade-lab"


def require_empty_runner(runner: str, installed: bool, has_data: bool) -> None:
    if runner != "github-hosted" or installed or has_data:
        raise RuntimeError("An empty GitHub-hosted Windows runner is required")


def verify_baseline(package: Path) -> None:
    receipt = ROOT / "validation/windows-v1-rc2-candidate-2026-12-21.json"
    candidate = json.loads(receipt.read_text(encoding="utf-8"))["candidate"]
    expected = candidate["packages"]["openems-agent.msi"]["sha256"]
    if candidate["version"] != "1.0.0" or hashlib.sha256(package.read_bytes()).hexdigest() != expected:
        raise ValueError("Unexpected Windows 1.0.0 MSI digest")


def failure_stage(log: Path) -> str:
    if not log.is_file():
        return "unknown"
    text = log.read_text(encoding="utf-16", errors="replace")
    action = re.search(r"^Action ended [0-9: ]+: ([A-Za-z0-9_]+)\. Return value 3\.", text, re.MULTILINE)
    return action[1] if action else "unknown"


def install(package: Path, log: Path, *options: str) -> None:
    code = msiexec("/i", str(package), *options, log=log)
    if code:
        raise RuntimeError(f"{log.stem} returned {code} during {failure_stage(log)}")


def wait_until(condition, description: str) -> None:
    deadline = time.monotonic() + 75
    while time.monotonic() < deadline:
        if condition():
            return
        time.sleep(1)
    raise TimeoutError(description)


def service_pid(status: str) -> int:
    match = re.search(r"^\s*PID\s*:\s*([1-9][0-9]*)\s*$", status, re.MULTILINE)
    if match is None:
        raise RuntimeError("Cannot verify a running agent process")
    return int(match[1])


def custom_page_visible() -> bool:
    conn = http.client.HTTPConnection("127.0.0.1", 80, timeout=3)
    try:
        conn.request("GET", "/", headers={"Host": SITES[0]})
        response = conn.getresponse()
        body = response.read()
        return response.status == 200 and b"Example Labs" in body and SITES[0].encode() in body
    except (OSError, http.client.HTTPException):
        return False
    finally:
        conn.close()


def test_upgrade_keeps_enrollment_and_reloads_branding_offline(tmp_path):
    if os.name != "nt" or os.environ.get("GITHUB_ACTIONS") != "true":
        raise RuntimeError("Use the dedicated Windows CI step")
    require_empty_runner(os.environ.get("RUNNER_ENVIRONMENT", ""),
                         INSTALL_DIR.exists() or "1060" not in sc("query", "openems-agent"), DATA_DIR.exists())
    old = Path(os.environ["RUNNER_TEMP"]) / "baseline.msi"
    new = ROOT / "openems-agent.msi"
    verify_baseline(old)
    assert new.is_file()
    hosts = tmp_path / "hosts"
    original = b"# upgrade test\r\n"
    hosts.write_bytes(original)
    installed = None
    try:
        with live_server() as (_, origin, client):
            profile = "/api/v1/profiles/Default"
            rules = {"web_filter": {"blocked": list(SITES)}}
            first = client.post(profile, json=rules)
            first.raise_for_status()
            install(old, tmp_path / "old.log", f"SERVER={origin}", f"INVITATION={INVITATION}",
                    f"DEVID={DEVICE}", f"HOSTSFILE={hosts}")
            installed = old

            def acknowledged(version):
                response = client.get("/api/v1/endpoints/detail", params={"devid": DEVICE})
                return response.status_code == 200 and response.json()["config_version"] == version

            wait_until(lambda: acknowledged(first.json()["version"]), "Baseline policy not applied")
            identity = detail(client, DEVICE)["client_id"]
            assert identity and all(site in hosts.read_text() for site in SITES)
            second = client.post(profile, json={**rules, "block_page": {
                "organization": "Example Labs", "title": "Restricted", "message": "Contact support",
                "primary_color": "#123456", "secondary_color": "#087E72", "show_category": False,
            }})
            second.raise_for_status()
            # Enable the HTTP listener on upgrade, after a successful basic installation.
            with socket.socket() as probe:
                probe.bind(("127.0.0.1", 80))
            install(new, tmp_path / "upgrade.log", "BLOCKPAGE=1")
            installed = new
            wait_until(lambda: acknowledged(second.json()["version"]) and custom_page_visible(),
                       "The upgraded service did not display the published page")
            assert detail(client, DEVICE)["client_id"] == identity
            assert all(site in hosts.read_text() for site in SITES)

        # Administrators cannot directly stop the protected service. Exercise the
        # installer's service lifecycle without the API, then prove a new process served the page.
        previous_pid = service_pid(sc("queryex", "openems-agent"))
        repair = tmp_path / "repair.log"
        code = msiexec("/fa", str(new), log=repair)
        if code:
            raise RuntimeError(f"Offline repair returned {code} during {failure_stage(repair)}")
        wait_until(custom_page_visible, "The offline service lost its block page")
        assert service_pid(sc("queryex", "openems-agent")) != previous_pid
        assert all(site in hosts.read_text() for site in SITES)
    finally:
        if installed is not None:
            assert msiexec("/x", str(installed), log=tmp_path / "remove.log") == 0
    assert "1060" in sc("query", "openems-agent")
    assert hosts.read_bytes() == original
