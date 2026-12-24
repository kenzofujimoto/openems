# Linux acceptance and supported backends

This package contains native binaries, a systemd service and the `openems-platform` lifecycle helper. It never installs Python on the endpoint. Package installation does not enroll or start the agent.

After reviewing the server address and invitation, configure with `/usr/bin/openems-agent configure --server https://YOUR-SERVER --devid YOUR-DEVICE --config-path /etc/openems/agent.json --dns-filter --invitation YOUR-INVITATION`. Prefer passing the invitation through the existing `OPENEMS_INVITATION` mechanism rather than shell history. Protect configuration/state as root mode 0600 and directories as 0700. Then enable/start `openems-agent.service`. The package retains enrollment/state on removal and reinstalls.

DNS filtering requires `systemd-resolved` version 256 or later. Record `resolvectl dns` and `resolvectl domain` before installation. A pre-existing global `127.0.0.1` DNS server or `~.` route conflicts with the agent. On cleanup the agent briefly resets `Domains=` in its own file, reloads via `SIGHUP`, removes the file and reloads again. Compare both outputs to the baseline after cleanup. Neither the managed DNS server nor the global `~.` route should remain.

The agent creates `/etc/systemd/resolved.conf.d` with mode `0755` only when missing. Existing directory permissions stay unchanged. The directory must be owned by `root` and deny write access to group and others. If the directory cannot be read and traversed by the resolver, stop and ask the administrator to review its permissions. Keep the private OpenEMS directories at `0700`.

DNS routing requires active systemd-resolved, its normal stub configuration, local port 53, and no conflicting per-link `~.` route (for example a full-tunnel VPN). An owned `/etc/systemd/resolved.conf.d/90-openems.conf` routes to the local resolver. Real upstream addresses are read from `/run/systemd/resolve/resolv.conf` and saved before redirecting. Loopback servers are never used as upstreams. `ExecStopPost` removes the owned drop-in on shutdown, failure or restart. Before reporting success, check that `resolvectl dns` lists only `127.0.0.1` globally and `resolvectl domain` shows a global `~.` without a competing per-link root route. Check the unit result after stopping it and verify that the global DNS no longer points to the agent. NetworkManager-only DNS routing is unsupported and is refused before changing the machine.

USB control requires USBGuard running, an explicitly configured `RuleFolder=/etc/usbguard/rules.d/`, and no active main-rule file or earlier rule that would hide the managed rule. A dedicated managed rule folder is recommended. Only storage allow/block rules by VID, PID, serial or storage class are supported. HID devices and hubs are exempted before storage rules; mixed HID/storage devices are deliberately left usable. Read-only and Windows instance IDs are unsupported and produce a failed policy application, never a success ACK. Existing USBGuard security rules are not rewritten to make a conflicting policy fit.

Pre-execution application control requires active fapolicyd and a rules.d configuration whose earlier rules do not allow execution before the managed denials. Absolute path and SHA-256 rules are supported; hashes require `integrity=sha256` in fapolicyd.conf. Publisher, name-based pre-execution and per-application network rules are unsupported. Legacy exact process-name termination remains a separate fallback.

Root can stop/remove this user-mode agent. Windows MSI anti-tamper guarantees must not be inferred for Linux. Browser DoH policies, WFP and the Windows trusted HTTPS block-page CA are not Linux capabilities. Do not configure Windows-only flags for this package.

## Read-only lifecycle checks

Use a clean, disposable Debian 13 amd64 VM with systemd, active systemd-resolved, and only its normal `127.0.0.53` stub in `/etc/resolv.conf`. This exercise uses DNS filtering. USBGuard and fapolicyd are optional and need separate acceptance. Keep a tested VM snapshot, console access and a copy of the test package outside the VM.

Run from the **source checkout** as an ordinary lab user with Python 3.11 or newer. The checker is a separate lab tool and is never installed with the agent. Run each command at the indicated stage, never as a single batch. Use `--recovery-confirmed` only after checking the external restore path. The flag records an operator decision. This tool cannot create, discover or test an external snapshot.

1. Before installation, start from a clean machine without previous OpenEMS files or private directories.

   ```sh
   python3 -B -m deploy.lab_check linux --phase before-install --recovery-confirmed
   ```

   Save the JSON and its `baseline` value outside the guest. It is a fingerprint of platform, architecture, OS version and network file contents. Keep this evidence private. A digest cannot restore a machine.

2. After the scenarios below and **before stopping the agent**, set `BASELINE` to the saved digest and supply the actual approved build version. This example assumes 1.1.0.

   ```sh
   python3 -B -m deploy.lab_check linux --phase before-removal --baseline "$BASELINE" --version 1.1.0 --recovery-confirmed
   ```

   The live phase checks digest format only because active policies can change network files. Confirm the digest belongs to this test and that the external recovery point still exists before proceeding.

3. Only after successful removal, compare with the original baseline.

   ```sh
   python3 -B -m deploy.lab_check linux --phase after-removal --baseline "$BASELINE"
   ```

Before removal, the Debian package version and architecture, installed CLI version, active unit, DNS drop-in and Rust helper's resolved capability must match. Remove only the reviewed lab package using the normal package manager. Retain the private directories and journals. If cleanup fails, keep the binaries and journals available for investigation. Do not manually delete a conflicting rule or force a purge.

After removal, check the agent unit and binaries are gone, the managed DNS drop-in is absent, systemd-resolved is active and the original hosts and resolver files match. Independently confirm DNS resolution and inspect any USBGuard or fapolicyd rules used by this test. A matching resolver file alone does not establish working network access.

Exit 0 and `ready: true` cover only the checks for that stage. Any other result means stop, preserve evidence and investigate. Private directories must remain root-owned with mode 0700. The checker does not open enrollment files, establish policy ACK, prove private state integrity or grant acceptance. Record those observations separately. It never starts or stops a service, edits a file, runs the uninstaller or performs a restore.

## Runtime acceptance

Real acceptance requires a disposable Linux VM, not Windows Sandbox or an unprivileged build container:

1. Install/configure, verify enrollment and actual policy ACK; reboot and verify systemd restart/cache.
2. Query a blocked name and an allowed name through system DNS; stop the service and confirm normal DNS returns. Inject a failed agent start and repeat restoration.
3. Verify location CIDR/gateway/suffix signals and transitions without server contact.
4. With USB passthrough, confirm storage deny/allow by serial; verify keyboard/mouse remain usable. Unsupported read-only must fail explicitly.
5. Deny a disposable executable by hash, rename it and confirm fapolicyd still refuses execution; release it and verify access returns. Test publisher/network refusal explicitly.
6. Remove the package and confirm only owned snippets disappear, foreign DNS/policy files remain and the private state is retained. Change a managed snippet manually and verify cleanup refuses to overwrite that edit and retains its recovery journal.

An archive inspection or a green unit test is not a passed hardware/VM acceptance. Record command output, applied policy, reboot evidence and restoration checks before marking this phase accepted.
