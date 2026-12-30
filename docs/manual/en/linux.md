# Install and evaluate the Linux agent

!!! warning "Lab only · Operational acceptance pending"
    Use a disposable **Debian 13 amd64 VM** with a working recovery console. The Linux milestone is **1.2**. The examples use a **1.1.2 candidate** package. Building it or passing local checks does not authorize distribution.

This procedure covers a fresh DEB installation with system DNS filtering. It changes DNS routing inside the VM. A build container cannot verify these changes or physical USB behavior. Root can stop the agent. Windows tamper protection, browser DoH policies, WFP, and the Windows HTTPS block page trust chain are outside this evaluation.

## RPM lab results

The [1.1.2 build from 90a8d08](https://github.com/kenzofujimoto/openems/commit/90a8d08da5fafaa1f0bbfa4a59c60fd8b2511ccc) completed lifecycle tests on Fedora 44 and AlmaLinux 10.3 x86_64 in isolated VMs. The tests used a simulated HTTP API. TLS, USBGuard, fapolicyd, package signing and the Debian build still need separate validation.

Use a fresh snapshot for each RPM build, even if the version number matches. Before testing hosts mode, run `ls -Z /etc/hosts` and `matchpathcon -V /etc/hosts` on SELinux systems. Stop if the label differs from the system policy. The agent preserves the existing label, including an incorrect label left by an earlier installation.

## 1. Prepare the VM and baseline

1. Verify that you can restore a snapshot or backup stored outside the VM. Keep an independent console open in case DNS fails. Use a clean VM with no existing OpenEMS enrollment.
2. Prepare a [lab server](inicio.md) with a trusted HTTPS origin the VM can reach. Publish an unrestricted profile for a dedicated [group](grupos.md) named `LinuxLab`. Check automatic assignments.
3. Choose a test domain and an allowed control domain that both resolve through the VM's normal resolver. Replace `example.net` and `example.org` below with names you control. Record the initial results and existing DNS, USBGuard, and fapolicyd settings privately.
4. From the matching repository checkout on the VM, run the lab checker as a **regular user** with Python 3.11 or later. Use `--recovery-confirmed` only after verifying the external recovery path.

```bash
python3 -B -m deploy.lab_check linux --phase before-install --recovery-confirmed
```

Keep the JSON `baseline` value outside the VM and set the shell variable `BASELINE` to that value for subsequent checks. Stop on any failed prerequisite. The checker reads local state. The native service itself does not require Python.

## 2. Check the package and resolver

Use a package and manifest from the same trusted build. If you need to prepare them, run the following from the project root on a Linux amd64 build host with Rust, Cargo, and Python. The agent and `openems-platform` helper must be matching 64-bit ELF binaries.

```bash
cargo build --locked --release --manifest-path agent-rs/Cargo.toml \
  --bin openems-agent --bin openems-platform
python3 deploy/linux/build_package.py --format deb \
  --agent agent-rs/target/release/openems-agent \
  --helper agent-rs/target/release/openems-platform --output dist/linux
```

The candidate builder reads `app/__init__.py` through `tools/release_version.py`. Compare the source revision, version, architecture, and SHA-256 with the trusted build record. Transfer the DEB and companion JSON from `dist/linux` to the lab. From the directory containing the DEB, run these checks.

```bash
pkg=./openems-agent_1.1.2_amd64.deb
dpkg-deb --field "$pkg" Package Version Architecture
sha256sum "$pkg"
systemctl is-active systemd-resolved.service
resolvectl --version
resolvectl dns
resolvectl domain
```

DNS filtering requires `systemd-resolved` version 256 or later. Record `resolvectl dns` and `resolvectl domain` before installation. A pre-existing global `127.0.0.1` DNS server or `~.` route conflicts with the agent. On cleanup the agent briefly resets `Domains=` in its own file, reloads via `SIGHUP`, removes the file and reloads again. Compare both outputs to the baseline after cleanup. Neither the managed DNS server nor the global `~.` route should remain.

The agent creates `/etc/systemd/resolved.conf.d` with mode `0755` only when missing. Existing directory permissions stay unchanged. The directory must be owned by `root` and deny write access to group and others. If the directory cannot be read and traversed by the resolver, stop and ask the administrator to review its permissions. Keep the private OpenEMS directories at `0700`.

Verify that `systemd-resolved` is active, the system uses its normal stub resolver, and the agent can bind `127.0.0.1:53`. The resolver needs a non-loopback upstream. A per-link `~.` route, for example from a full-tunnel VPN, conflicts with the managed route. Stop if any prerequisite fails. NetworkManager-only DNS routing is unsupported.

The builder also supports `--format rpm` with native `rpmbuild`. RPM and arm64 packaging require separate evaluation. The Debian checks below cover only this VM.

For upgrade and reinstall tests, start from a separate snapshot of an enrolled VM. Check the device identity, service activation, policy ACK, and DNS recovery after each change. Test RPM separately on Fedora and a RHEL-compatible VM.

## 3. Install and configure

```bash
sudo apt install ./openems-agent_1.1.2_amd64.deb
```

A first install creates private directories and a systemd unit. It leaves enrollment and activation to the operator. Verify the installed binary hashes against `agent_sha256` and `helper_sha256` in the manifest.

```bash
sha256sum /usr/bin/openems-agent /usr/libexec/openems-platform
```

In **Settings**, generate a single-use invitation for `LinuxLab`. Substitute your HTTPS server origin and a unique lab device ID below. Run only this block in a **root Bash session** on the VM. Enter the invitation at the hidden prompt. Stop if configuration fails.

```bash
(
  set +x
  umask 077
  IFS= read -rs -p "Invitation " OPENEMS_INVITATION </dev/tty || exit 1
  printf "\n"
  test -n "$OPENEMS_INVITATION" || exit 1
  export OPENEMS_INVITATION
  /usr/bin/openems-agent configure \
    --server https://ems.example.org --devid LAB-LINUX-01 --vdom LinuxLab \
    --config-path /etc/openems/agent.json \
    --state-path /var/lib/openems/state.json --dns-filter
)
```

Verify root ownership, mode `0700` on `/etc/openems` and `/var/lib/openems`, and `0600` on configuration and state files as they appear. Protect the configuration even before enrollment because it can hold the invitation. Return to your regular account.

```bash
sudo systemctl enable --now openems-agent.service
systemctl is-active openems-agent.service
resolvectl dns
resolvectl domain
```

Look for `Global: 127.0.0.1` as the only global DNS server and `~.` in the global domains. After stopping the agent, check `systemctl show openems-agent.service -p Result` for `Result=success` and confirm the global DNS no longer points to the agent.

Check **Devices** for the expected device, effective group, and acknowledgment (**ACK**) of the published version. Confirm the applied digest and absence of errors. If activation fails, inspect the local service log privately and verify DNS restoration before continuing.

## 4. Test one control at a time

[Publish a simple block](dominios.md) for the test domain only. Wait for the new ACK. Compare these system resolver queries with the baseline.

```bash
resolvectl query --type=A example.net
resolvectl query --type=A example.org
```

Expect a blocking response for the test name and normal resolution for the control. Confirm the event and time in **Events**. Reboot the VM and verify automatic startup. With only the management server unreachable, check that the cached policy still works. Restore connectivity and verify synchronization.

| Exercise | Prerequisites and expected behavior |
| --- | --- |
| DNS recovery | Check normal resolution after a service stop and after a controlled startup failure in a separate snapshot. Verify that the managed route is gone. |
| Network locations | With the server unreachable, compare policy selection on two known networks using CIDR, gateway, and DNS suffix signals. |
| USB storage | Use physical passthrough, a disposable drive, and active USBGuard with `RuleFolder=/etc/usbguard/rules.d/`. Check block and release by serial. Keep the keyboard and mouse usable. Mixed HID/storage devices remain usable. |
| Application execution | With active fapolicyd, test an absolute path without spaces or a SHA-256 rule with `integrity=sha256`. For a hash block, try both a harmless executable and its renamed copy, then release both. |
| Unsupported requests | USB read-only, Windows instance IDs, publisher or name-based pre-execution rules, and per-application network blocks must not produce a successful enforcement ACK. Exact process-name termination is a separate fallback. |

Check the capabilities reported by the agent and the server's compatibility warnings before each publication. If USBGuard has active main-file rules or earlier rules take precedence in either service, stop and investigate. Preserve existing security rules. Record unavailable hardware or a missing backend as **untested**.

## 5. Release, remove, and verify

Restore the original policy, wait for the ACK, and verify access. Run the next check **while the agent is active**, from the repository root as the regular user. Use the version actually verified in step 2.

```bash
python3 -B -m deploy.lab_check linux --phase before-removal --recovery-confirmed --version 1.1.2 --baseline "${BASELINE:?Set BASELINE}"
```

Stop the service and recheck both names. The `ExecStopPost` hook should remove the owned `/etc/systemd/resolved.conf.d/90-openems.conf` entry.

```bash
sudo systemctl stop openems-agent.service
resolvectl query --type=A example.net
resolvectl query --type=A example.org
```

If resolution differs from the baseline, pause removal and use the recovery console. If DNS is restored, remove the package and run the final check.

```bash
sudo apt remove openems-agent
```

```bash
python3 -B -m deploy.lab_check linux --phase after-removal --baseline "${BASELINE:?Set BASELINE}"
```

Verify that the unit, binaries, and owned policy snippets are gone. Compare `/etc/hosts`, `/etc/resolv.conf`, and unrelated policies with the baseline. Keep private state under `/etc/openems` and `/var/lib/openems` protected. In a separate recovery exercise, a locally edited managed file should trigger a refusal and preserve its recovery journal.

Record the build hash, OS, policy versions, ACKs, observed behavior, reboot, and restoration results. Exclude real device identifiers, invitations, private state, internal addresses, and raw logs from public reports. Review the [Linux backend requirements](https://github.com/kenzofujimoto/openems/blob/main/deploy/linux/SUPPORT.md) and [release scope](releases.md) before reporting any acceptance result.
