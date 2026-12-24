# macOS delivery limits and acceptance

The launchd definition and signed installer builder package the existing native compatibility mode. They are not a complete macOS security product. Network Extension DNS filtering and Endpoint Security USB/application pre-execution enforcement are **not implemented**. Those components need a Mac build/test environment, Apple Developer ID, signing/notarization, and the entitlements approved by Apple. No entitlement placeholder or unsigned extension is presented as a working feature.

Build a native Mach-O `openems-agent` on a Mac, sign it using the organization's Developer ID Application identity and verify its signature. Set `OPENEMS_INSTALLER_IDENTITY` to the Developer ID Installer identity already available in the keychain; run `build-package.sh SIGNED-AGENT OUTPUT.pkg`. The script refuses a non-Mac host and an unsigned agent. Submit the final package through the organization's `notarytool` keychain profile and staple the accepted ticket before distribution. This repository does not store signing credentials or bypass Gatekeeper.

The installer creates private configuration/state directories and installs the daemon definition, but does not activate it before enrollment/configuration. Configure `/etc/openems/agent.json` using the native CLI and keep `dns_filter`, `anti_bypass`, and `block_page_https` disabled. Only explicit hosts-file domain blocking, policy synchronization/cache, and exact process-name termination are compatibility capabilities. Load using `launchctl bootstrap system /Library/LaunchDaemons/com.openems.agent.plist` only after reviewing the configuration. Root can stop this daemon; do not infer Windows tamper protection or tray notifications.

## Read-only lifecycle checks

Use an isolated Mac with native arm64 or x86_64 execution and launchd. Keep a tested restorable image or VM snapshot, console access and the signed package outside the test system. Verify the installer identity, notarization and Gatekeeper acceptance separately. A valid local code signature alone does not establish those facts.

Run from the **source checkout** as an ordinary lab user with Python 3.11 or newer. The checker is a separate lab tool and is never installed with the agent. Run each command at the indicated stage, never as a single batch. Use `--recovery-confirmed` only after checking the external restore path. The flag records an operator decision. This tool cannot create, discover or test an external snapshot.

1. Before installation, start from a clean machine without previous OpenEMS files or private directories.

   ```sh
   python3 -B -m deploy.lab_check macos --phase before-install --recovery-confirmed
   ```

   Save the JSON and its `baseline` value outside the guest. It is a fingerprint of platform, architecture, OS version and network file contents. Keep this evidence private. A digest cannot restore a machine.

2. After the scenarios below and **before stopping the agent**, set `BASELINE` to the saved digest and supply the actual approved build version. This example assumes 1.1.0.

   ```sh
   python3 -B -m deploy.lab_check macos --phase before-removal --baseline "$BASELINE" --version 1.1.0 --recovery-confirmed
   ```

   The live phase checks digest format only because active policies can change network files. Confirm the digest belongs to this test and that the external recovery point still exists before proceeding.

3. Only after successful removal, compare with the original baseline.

   ```sh
   python3 -B -m deploy.lab_check macos --phase after-removal --baseline "$BASELINE"
   ```

Before removal, the receipt and CLI version must match. The daemon must be running, the executable must include the native architecture and its signature must verify. Follow the removal sequence below. Stop on any failure and retain the binary for recovery until hosts cleanup succeeds. Keep the package receipt and private enrollment directories.

After removal, check that launchd no longer knows the job, its plist and binary are absent and the original hosts file matches. Independently verify release of the blocked name. A preserved receipt is intentional. An unexpected launchctl diagnostic is inconclusive and stops this check.

Exit 0 and `ready: true` cover only the checks for that stage. Any other result means stop, preserve evidence and investigate. Private directories must remain root-owned with mode 0700. The checker does not open enrollment files, establish policy ACK, prove private state integrity or grant acceptance. Record those observations separately. It never starts or stops a service, edits a file, runs the uninstaller or performs a restore.

## Runtime acceptance

Mac acceptance remains external: signed/notarized install, enrollment, policy ACK, offline cache after reboot, launchd restart, explicit hosts blocking/release, process-name fallback and uninstall restoring the managed hosts block. Before removal, boot out the daemon, run `cleanup-hosts --config /etc/openems/agent.json`, and remove only the installed binary/plist; preserve private enrollment state until its lifecycle is agreed. Full DNS/USB/publisher/hash enforcement cannot be marked passed until the native extension implementations and physical Mac tests exist.
