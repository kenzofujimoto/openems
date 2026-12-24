"""Read-only evidence for a disposable desktop lab. Never install or remove anything."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import platform
import re
import stat
import subprocess
from pathlib import Path

from deploy.linux import lab as linux
from deploy.macos import lab as macos

PRIVATE = ("/etc/openems", "/var/lib/openems")
HOSTS = "/etc/hosts"


class Probe:
    """Local read-only boundary. Never export raw files, service records, or command errors."""

    def __init__(self) -> None:
        self.system = platform.system()
        self.machine = platform.machine()
        self.uid = os.geteuid() if os.name == "posix" else -1
        self.os_version = ""
        if self.system == "Linux":
            release = platform.freedesktop_os_release()
            if release["ID"] == "debian":
                self.os_version = release.get("VERSION_ID", "")
        elif self.system == "Darwin":
            self.os_version = platform.mac_ver()[0]

    @staticmethod
    def run(*args: str) -> tuple[int, str, str]:
        process = subprocess.run(  # noqa: S603 - only fixed read-only commands from platform adapters
            args, capture_output=True, stdin=subprocess.DEVNULL, timeout=10,
            env={"PATH": "/usr/bin:/bin:/usr/sbin:/sbin", "LC_ALL": "C"},
            text=True, encoding="utf-8", errors="replace", check=False,
        )
        return process.returncode, process.stdout.strip(), process.stderr.strip()

    @staticmethod
    def present(path: str) -> bool:
        try:
            info = Path(path).lstat()
        except FileNotFoundError:
            return False
        # The lab must not follow a substituted binary, unit, or enrollment directory.
        expected = stat.S_ISDIR if path in PRIVATE else stat.S_ISREG
        if not expected(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o022:
            raise PermissionError("unsafe installation path")
        if path in PRIVATE and stat.S_IMODE(info.st_mode) != 0o700:
            raise PermissionError("unexpected private directory permissions")
        return True

    @staticmethod
    def read(path: str) -> bytes:
        file = Path(path)
        if not file.is_file():
            raise ValueError("missing baseline file")
        with file.open("rb") as stream:
            data = stream.read(4 * 1024 * 1024 + 1)
        if not data or len(data) > 4 * 1024 * 1024:
            raise ValueError("invalid baseline size")
        return data


def check(args: argparse.Namespace, probe: Probe) -> dict:
    live = args.phase == "before-removal"
    fresh = args.phase == "before-install"
    target = linux if args.target == "linux" else macos
    report = {"ready": False, "target": args.target, "phase": args.phase}
    if probe.system != target.SYSTEM or probe.uid <= 0:
        return {**report, "reason": "run-as-unprivileged-user-on-target"}
    if (fresh or live) and not args.recovery_confirmed:
        return {**report, "reason": "external-recovery-not-confirmed"}
    if not fresh and not re.fullmatch("[0-9a-f]{64}", args.baseline or ""):
        return {**report, "reason": "original-baseline-required"}
    if live and not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", args.version or ""):
        return {**report, "reason": "expected-version-required"}
    if not target.supported(probe):
        return {**report, "reason": "unsupported-os-or-architecture"}
    report.update(architecture=probe.machine, os_version=probe.os_version)
    if any(probe.present(path) != (not fresh) for path in PRIVATE):
        return {**report, "reason": "unexpected-enrollment-directories"}
    if any(probe.present(path) != live for path in target.INSTALLATION):
        return {**report, "reason": "unexpected-package-files"}
    checks = target.inspect(probe, live, args.version)
    network = b""
    if target is linux:
        network = probe.read("/etc/resolv.conf")
        checks["resolved_stub"] = linux.uses_resolved_stub(network)
    report["checks"] = checks
    if not all(checks.values()):
        return {**report, "reason": "platform-check-failed"}
    if live:
        report["agent_version"] = args.version
    else:
        hosts = probe.read(HOSTS)
        if b"openems managed block" in hosts:
            return {**report, "reason": "managed-hosts-markers-remain"}
        fingerprint = hashlib.sha256(f"{probe.system}:{probe.os_version}:{probe.machine}".encode())
        for data in (hosts, network):
            fingerprint.update(hashlib.sha256(data).digest())
        if fresh:
            report["baseline"] = fingerprint.hexdigest()
        elif fingerprint.hexdigest() != args.baseline:
            return {**report, "reason": "baseline-changed"}
    return {**report, "ready": True}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=["linux", "macos"])
    parser.add_argument("--phase", choices=["before-install", "before-removal", "after-removal"], required=True)
    parser.add_argument("--recovery-confirmed", action="store_true", help="Operator verified external recovery.")
    parser.add_argument("--baseline", help="SHA-256 from before-install")
    parser.add_argument("--version", help="Expected agent and package version before removal")
    args = parser.parse_args(argv)
    try:
        report = check(args, Probe())
    except (OSError, ValueError, subprocess.SubprocessError):
        report = {"ready": False, "target": args.target, "phase": args.phase, "reason": "probe-unavailable"}
    print(json.dumps(report, sort_keys=True))
    return 0 if report["ready"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
