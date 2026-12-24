"""Debian DNS lab. The Rust helper remains authoritative for backend capability discovery."""
from __future__ import annotations

import json
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from deploy.lab_check import Probe

SYSTEM = "Linux"
AGENT = "/usr/bin/openems-agent"
HELPER = "/usr/libexec/openems-platform"
INSTALLATION = (AGENT, HELPER, "/usr/lib/systemd/system/openems-agent.service")
DNS = "/etc/systemd/resolved.conf.d/90-openems.conf"


def supported(probe: Probe) -> bool:
    if probe.machine != "x86_64" or probe.os_version != "13":
        return False
    code, architecture, _ = probe.run("dpkg", "--print-architecture")
    return code == 0 and architecture == "amd64"


def uses_resolved_stub(contents: bytes) -> bool:
    # The lab exercises the normal stub path only. Rust checks the upstreams separately.
    directives = [line.partition(b"#")[0].split() for line in contents.splitlines()]
    servers = [fields[1:] for fields in directives if fields and fields[0].lower() == b"nameserver"]
    return servers == [[b"127.0.0.53"]]


def inspect(probe: Probe, live: bool, version: str | None) -> dict[str, bool]:
    code, state, _ = probe.run("systemctl", "is-active", "systemd-resolved.service")
    checks = {"resolved_running": code == 0 and state == "active", "dns_dropin_expected": probe.present(DNS) == live}
    code, output, _ = probe.run("systemctl", "show", "openems-agent.service", "-p", "LoadState,ActiveState,SubState")
    expected = {"LoadState=loaded", "ActiveState=active", "SubState=running"} if live else {
        "LoadState=not-found", "ActiveState=inactive", "SubState=dead",
    }
    checks["expected_service_state"] = code == 0 and set(output.splitlines()) == expected
    if live:
        code, package, _ = probe.run("dpkg-query", "-W", "-f=${db:Status-Status} ${Version} ${Architecture}",
                                     "openems-agent")
        checks["package"] = code == 0 and package == f"installed {version} amd64"
        if checks["package"]:
            code, binary, _ = probe.run(AGENT, "--version")
            checks["binary_version"] = code == 0 and binary == f"openems-agent {version}"
            code, output, _ = probe.run(HELPER, "capabilities")
            tags = json.loads(output)
            checks["dns_capability"] = code == 0 and isinstance(tags, list) and "web-filter:systemd-resolved" in tags
    return checks
