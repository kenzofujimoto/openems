"""Native macOS compatibility-mode lab. Leave package receipts and enrollment intact."""
from __future__ import annotations

import re
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from deploy.lab_check import Probe

SYSTEM = "Darwin"
AGENT = "/usr/local/libexec/openems-agent"
INSTALLATION = (AGENT, "/Library/LaunchDaemons/com.openems.agent.plist")
BASELINE_FILES: tuple[str, ...] = ()


def supported(probe: Probe) -> bool:
    if probe.machine not in {"x86_64", "arm64"} or not re.fullmatch(r"\d+\.\d+(\.\d+)?", probe.os_version):
        return False
    # Intel hardware may have no translation key. An explicit positive value means Rosetta.
    code, translated, _ = probe.run("sysctl", "-in", "sysctl.proc_translated")
    return code == 0 and translated in {"", "0"}


def inspect(probe: Probe, live: bool, version: str | None) -> dict[str, bool]:
    code, state, error = probe.run("launchctl", "print", "system/com.openems.agent")
    if not live:
        return {"daemon_absent": code == 113 and "Could not find service" in error}
    lines = {line.strip() for line in state.splitlines()}
    checks = {"daemon_running": code == 0 and "state = running" in lines and
              any(re.fullmatch(r"pid = [1-9]\d*", line) for line in lines)}
    code, receipt, _ = probe.run("pkgutil", "--pkg-info", "com.openems.agent")
    checks["receipt"] = code == 0 and {"package-id: com.openems.agent", f"version: {version}"} <= set(receipt.splitlines())
    code, binary, _ = probe.run("file", "-b", AGENT)
    checks["binary_architecture"] = code == 0 and "Mach-O" in binary and probe.machine in re.findall(r"\w+", binary)
    code, _, _ = probe.run("codesign", "--verify", "--strict", AGENT)
    checks["signature_integrity"] = code == 0
    if all(checks.values()):
        code, reported, _ = probe.run(AGENT, "--version")
        checks["binary_version"] = code == 0 and reported == f"openems-agent {version}"
    return checks
