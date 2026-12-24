"""Read-only lifecycle probes, with no service manager or installed agent required."""
import json
import subprocess
import stat
from types import SimpleNamespace
from pathlib import Path

import pytest

from deploy import lab_check

LINUX = "/usr/bin/openems-agent"
MAC = "/usr/local/libexec/openems-agent"
DNS = "/etc/systemd/resolved.conf.d/90-openems.conf"
PLIST = "/Library/LaunchDaemons/com.openems.agent.plist"
HELPER = "/usr/libexec/openems-platform"
UNIT = "/usr/lib/systemd/system/openems-agent.service"
PRIVATE = {"/etc/openems", "/var/lib/openems"}
HOSTS = b"127.0.0.1 localhost\n"
SECRET = "sensitive-output-not-for-logs"


class Lab:
    def __init__(self, target):
        self.target = target
        self.system = "Linux" if target == "linux" else "Darwin"
        self.machine = "x86_64" if target == "linux" else "arm64"
        self.uid = 501
        self.os_version = "13" if target == "linux" else "15.1"
        self.files = {"/etc/hosts": HOSTS, "/etc/resolv.conf": b"nameserver 127.0.0.53\n"}
        self.paths = set()
        self.calls = {
            ("dpkg", "--print-architecture"): "amd64",
            ("systemctl", "is-active", "systemd-resolved.service"): "active",
            ("systemctl", "show", "openems-agent.service", "-p", "LoadState,ActiveState,SubState"):
                "LoadState=not-found\nActiveState=inactive\nSubState=dead",
            ("sysctl", "-in", "sysctl.proc_translated"): "0",
            ("launchctl", "print", "system/com.openems.agent"): (113, "", "Could not find service"),
        }

    def run(self, *args):
        response = self.calls[args]
        if isinstance(response, Exception):
            raise response
        if isinstance(response, str):
            return 0, response, ""
        return response

    def present(self, path):
        return path in self.paths

    def read(self, path):
        return self.files[path]

    def installed(self):
        self.paths.update(PRIVATE)
        if self.target == "linux":
            self.paths.update((LINUX, HELPER, UNIT, DNS))
            self.calls.update({
                ("systemctl", "show", "openems-agent.service", "-p", "LoadState,ActiveState,SubState"):
                    "LoadState=loaded\nActiveState=active\nSubState=running",
                ("dpkg-query", "-W", "-f=${db:Status-Status} ${Version} ${Architecture}", "openems-agent"):
                    "installed 1.1.0 amd64",
                (HELPER, "capabilities"): '["platform:linux","web-filter:systemd-resolved"]',
                (LINUX, "--version"): "openems-agent 1.1.0",
            })
        else:
            self.paths.update((MAC, PLIST))
            self.calls.update({
                ("launchctl", "print", "system/com.openems.agent"): "state = running\npid = 24",
                ("pkgutil", "--pkg-info", "com.openems.agent"): "package-id: com.openems.agent\nversion: 1.1.0",
                ("codesign", "--verify", "--strict", MAC): "",
                ("file", "-b", MAC): "Mach-O 64-bit executable arm64",
                (MAC, "--version"): "openems-agent 1.1.0",
            })


def call(monkeypatch, capsys, lab, phase="before-install", *, recovery=True, baseline=None, version=None):
    monkeypatch.setattr(lab_check, "Probe", lambda: lab)
    args = [lab.target, "--phase", phase]
    if recovery:
        args.append("--recovery-confirmed")
    if baseline:
        args.extend(["--baseline", baseline])
    if version:
        args.extend(["--version", version])
    code = lab_check.main(args)
    captured = capsys.readouterr()
    assert SECRET not in captured.out + captured.err
    result = json.loads(captured.out)
    assert code == (0 if result["ready"] else 1)
    return result


@pytest.mark.parametrize("target", ["linux", "macos"])
def test_three_read_only_phases(monkeypatch, capsys, target):
    clean = Lab(target)
    baseline = call(monkeypatch, capsys, clean)["baseline"]
    assert len(baseline) == 64
    live = Lab(target)
    live.installed()
    assert not call(monkeypatch, capsys, live)["ready"]
    for recovery, saved, version in [(False, baseline, "1.1.0"), (True, None, "1.1.0"),
                                     (True, baseline, None), (True, baseline, "1.1.1")]:
        assert not call(monkeypatch, capsys, live, "before-removal", recovery=recovery, baseline=saved,
                        version=version)["ready"]
    assert call(monkeypatch, capsys, live, "before-removal", baseline=baseline, version="1.1.0")["ready"]
    assert not call(monkeypatch, capsys, live, "after-removal", baseline=baseline)["ready"]
    assert not call(monkeypatch, capsys, clean, "after-removal", baseline=baseline)["ready"]
    clean.paths.update(PRIVATE)
    assert call(monkeypatch, capsys, clean, "after-removal", recovery=False, baseline=baseline)["ready"]
    clean.files["/etc/hosts"] += b"192.0.2.1 foreign.example\n"
    assert not call(monkeypatch, capsys, clean, "after-removal", baseline=baseline)["ready"]


@pytest.mark.parametrize("target", ["linux", "macos"])
def test_rejects_unsafe_baselines(monkeypatch, capsys, target):
    lab = Lab(target)
    assert not call(monkeypatch, capsys, lab, recovery=False)["ready"]
    for key, value in [("uid", 0), ("machine", "i686"), ("system", "Windows"), ("os_version", "")]:
        modified = Lab(target)
        setattr(modified, key, value)
        assert not call(monkeypatch, capsys, modified)["ready"]
    for marker in [b"# >>> openems managed block >>>", b"# <<< openems managed block <<<"]:
        lab.files["/etc/hosts"] = HOSTS + marker
        assert not call(monkeypatch, capsys, lab)["ready"]


@pytest.mark.parametrize("target,command,result,live", [
    ("linux", ("systemctl", "is-active", "systemd-resolved.service"), "inactive", False),
    ("linux", ("dpkg", "--print-architecture"), "arm64", False),
    ("linux", (HELPER, "capabilities"), '["platform:linux"]', True),
    ("linux", (LINUX, "--version"), "openems-agent 1.1.01", True),
    ("macos", ("sysctl", "-in", "sysctl.proc_translated"), "1", False),
    ("macos", ("launchctl", "print", "system/com.openems.agent"), (1, "", SECRET), False),
    ("macos", ("launchctl", "print", "system/com.openems.agent"), "state = waiting", True),
    ("macos", ("file", "-b", MAC), "Mach-O 64-bit executable x86_64", True),
    ("macos", ("codesign", "--verify", "--strict", MAC), (1, "", SECRET), True),
    ("macos", ("pkgutil", "--pkg-info", "com.openems.agent"), "version: 1.1.01", True),
    ("macos", ("sysctl", "-in", "sysctl.proc_translated"), subprocess.TimeoutExpired(SECRET, 2), False),
    ("linux", ("dpkg", "--print-architecture"), OSError(SECRET), False),
])
def test_rejects_wrong_or_missing_runtime(monkeypatch, capsys, target, command, result, live):
    lab = Lab(target)
    if live:
        lab.installed()
    lab.calls[command] = result
    assert not call(monkeypatch, capsys, lab, "before-removal" if live else "before-install",
                    baseline="a" * 64, version="1.1.0")["ready"]


def test_linux_dns_must_be_restored(monkeypatch, capsys):
    lab = Lab("linux")
    baseline = call(monkeypatch, capsys, lab)["baseline"]
    lab.paths.update(PRIVATE | {DNS})
    assert not call(monkeypatch, capsys, lab, "after-removal", baseline=baseline)["ready"]
    lab.paths.remove(DNS)
    lab.files["/etc/resolv.conf"] = b"nameserver 127.0.0.1\n"
    assert not call(monkeypatch, capsys, lab, "after-removal", baseline=baseline)["ready"]


@pytest.mark.parametrize("data", [
    b"nameserver 8.8.8.8\n",
    b"# nameserver 127.0.0.53\n",
    b"nameserver 127.0.0.53\nnameserver 192.0.2.1\n",
])
def test_rejects_non_stub_linux_baseline(monkeypatch, capsys, data):
    lab = Lab("linux")
    lab.files["/etc/resolv.conf"] = data
    assert not call(monkeypatch, capsys, lab)["ready"]


def test_intel_mac_and_unrecognized_launchctl_errors(monkeypatch, capsys):
    lab = Lab("macos")
    lab.machine = "x86_64"
    lab.calls["sysctl", "-in", "sysctl.proc_translated"] = ""
    assert call(monkeypatch, capsys, lab)["ready"]
    lab.calls["launchctl", "print", "system/com.openems.agent"] = (113, "", "permission error")
    assert not call(monkeypatch, capsys, lab)["ready"]


def test_unsafe_installation_paths_never_qualify(monkeypatch):
    def probe_mode(mode, uid=0):
        monkeypatch.setattr(Path, "lstat", lambda path: SimpleNamespace(st_mode=mode, st_uid=uid))

    probe_mode(stat.S_IFREG | 0o755)
    assert lab_check.Probe.present(LINUX)
    probe_mode(stat.S_IFDIR | 0o700)
    assert lab_check.Probe.present("/etc/openems")
    for mode, uid, path in [(stat.S_IFLNK | 0o777, 0, MAC), (stat.S_IFREG | 0o775, 0, LINUX),
                            (stat.S_IFREG | 0o755, 1000, HELPER), (stat.S_IFDIR | 0o750, 0, "/etc/openems")]:
        probe_mode(mode, uid)
        with pytest.raises(PermissionError):
            lab_check.Probe.present(path)


def test_command_boundary_never_inherits_credentials_or_path(monkeypatch):
    def run(command, **kwargs):
        assert command == ("systemctl", "is-active", "systemd-resolved.service")
        assert kwargs["env"] == {"PATH": "/usr/bin:/bin:/usr/sbin:/sbin", "LC_ALL": "C"}
        assert kwargs["stdin"] == subprocess.DEVNULL
        assert kwargs["timeout"] == 10
        assert not kwargs.get("shell")
        return subprocess.CompletedProcess(command, 0, "active\n", "")

    monkeypatch.setenv("OPENEMS_INVITATION", SECRET)
    monkeypatch.setattr(subprocess, "run", run)
    assert lab_check.Probe.run("systemctl", "is-active", "systemd-resolved.service") == (0, "active", "")


def test_baseline_reader_limits_and_platform_identification(tmp_path, monkeypatch):
    probe = lab_check.Probe
    candidate = tmp_path / "fixture"
    assert not probe.present(str(candidate))
    for contents in [b"", b"x" * (4 * 1024 * 1024 + 1)]:
        candidate.write_bytes(contents)
        with pytest.raises(ValueError):
            probe.read(str(candidate))
    with pytest.raises(ValueError):
        probe.read(str(tmp_path))
    candidate.write_bytes(HOSTS)
    assert probe.read(str(candidate)) == HOSTS
    monkeypatch.setattr(lab_check.platform, "system", lambda: "Linux")
    monkeypatch.setattr(lab_check.platform, "freedesktop_os_release", lambda: {"ID": "debian", "VERSION_ID": "13"})
    assert probe().os_version == "13"
    monkeypatch.setattr(lab_check.platform, "system", lambda: "Darwin")
    monkeypatch.setattr(lab_check.platform, "mac_ver", lambda: ("15.1", (), ""))
    assert probe().os_version == "15.1"
