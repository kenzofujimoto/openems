# Install and evaluate the macOS agent

!!! warning "Compatibility mode · Mac acceptance pending"
    Use a dedicated, recoverable lab Mac. The macOS milestone is **1.3**. The **1.1.0 candidate** used in these examples has no implied distribution approval. A signed package alone cannot establish operational acceptance.

The current implementation uses a root `launchd` daemon. Evaluate enrollment, policy synchronization, offline cache, explicit domain blocks in `/etc/hosts`, and termination by exact process name. Root can stop the daemon.

**Network Extension** DNS filtering and **Endpoint Security** controls for USB and pre-execution blocking are unimplemented. Do not mark category filtering, publisher or hash denial, USB restrictions, Windows tamper protection, or tray notifications as verified. Native extensions require additional implementation, approved entitlements, signing, and testing on a Mac.

Evaluate Apple silicon and Intel separately. Keep one set of results per architecture.

## 1. Prepare the Mac

1. Use a clean Mac running natively on arm64 or x86_64. Verify local recovery access and a restorable external backup. If the Mac is already enrolled, stop and preserve its identity and configuration.
2. Prepare a [lab server](inicio.md) with a trusted HTTPS origin. Publish an unrestricted profile to a dedicated [group](grupos.md) named `MacLab`. Verify automatic assignments.
3. Select two domains you control. Substitute them for `example.net` and `example.org` below. Confirm that both resolve and record their initial behavior. Keep a private baseline of `/etc/hosts` and existing services.
4. From the matching repository checkout on the Mac, run the lab checker as a **regular user** with Python 3.11 or later. Use `--recovery-confirmed` only after verifying the external recovery path.

```bash
python3 -B -m deploy.lab_check macos --phase before-install --recovery-confirmed
```

Keep the JSON `baseline` value outside the Mac. Set the shell variable `BASELINE` to that value for subsequent checks. Stop on any failed prerequisite. The checker reports local readiness. It cannot validate policy enforcement.

## 2. Verify the installer

If your operator already supplied a signed and notarized PKG, go directly to package verification. To build a candidate, the release operator needs a native Mach-O agent signed with the organization's **Developer ID Application** identity. Set `OPENEMS_INSTALLER_IDENTITY` to the **Developer ID Installer** identity available in the Mac keychain. Keep signing material and notary credentials out of the repository.

From the repository root on the build Mac, with the signed binary at `./openems-agent`, run the following commands.

```bash
codesign --verify --strict ./openems-agent
sh deploy/macos/build-package.sh ./openems-agent ./openems-agent.pkg
```

The builder reads the candidate version from `app/__init__.py` through `tools/release_version.py`. Submit the signed PKG using the organization's `notarytool` keychain profile. Wait for acceptance, staple the ticket, and record the final package hash. Keep build staging private.

On the lab Mac, verify the final PKG in its directory before installing it.

```bash
shasum -a 256 ./openems-agent.pkg
pkgutil --check-signature ./openems-agent.pkg
xcrun stapler validate ./openems-agent.pkg
```

Compare the SHA-256 and signing identity with the trusted build record. If verification fails, the ticket is absent, or Gatekeeper rejects the package, stop and return it to the release operator. Keep system protections enabled.

## 3. Install and configure

```bash
sudo installer -pkg ./openems-agent.pkg -target /
pkgutil --pkg-info com.openems.agent
codesign --verify --strict /usr/local/libexec/openems-agent
plutil -lint /Library/LaunchDaemons/com.openems.agent.plist
```

Verify the `com.openems.agent` receipt version and the installed binary's signature. The installer creates private directories and installs the daemon definition. Configure the device before loading the daemon.

In **Settings**, generate a single-use invitation for `MacLab`. Substitute your HTTPS origin and a unique lab device ID below. Run only this block in a **root Bash session**. Enter the invitation at the hidden prompt. Stop if configuration fails.

```bash
(
  set +x
  umask 077
  IFS= read -rs -p "Invitation " OPENEMS_INVITATION </dev/tty || exit 1
  printf "\n"
  test -n "$OPENEMS_INVITATION" || exit 1
  export OPENEMS_INVITATION
  /usr/local/libexec/openems-agent configure \
    --server https://ems.example.org --devid LAB-MAC-01 --vdom MacLab \
    --config-path /etc/openems/agent.json \
    --state-path /var/lib/openems/state.json
)
```

Keep `dns_filter`, `anti_bypass`, and `block_page_https` disabled. Check root ownership and mode `0700` on `/etc/openems` and `/var/lib/openems`. Check mode `0600` on configuration and state files as they appear. The configuration can hold the invitation until enrollment. Return to the regular account.

```bash
sudo launchctl bootstrap system /Library/LaunchDaemons/com.openems.agent.plist
sudo launchctl print system/com.openems.agent
```

Check the daemon state locally. In **Devices**, verify the expected identity, effective group, policy version, digest, and agent acknowledgment (**ACK**). Inspect `/var/log/openems-agent.log` privately if synchronization fails. A running process alone cannot confirm policy application.

## 4. Verify compatibility mode

1. Under **Policies → Web filter → Domains**, use **Block website** for one controlled domain. Keep only simple blocks in this test profile. Ordered rules, wildcards, categories, and monitoring require DNS capabilities. If the console reports an incompatibility, review the [group](grupos.md) before proceeding.
2. Publish, wait for the new ACK, and query both names with the system resolver. Compare with your initial results.

```bash
dscacheutil -q host -a name example.net
dscacheutil -q host -a name example.org
```

### Check the results and recovery

1. Check that the managed section of `/etc/hosts` covers the test domain and its `www` variant. With the configuration above, expect a `0.0.0.0` mapping. The control must remain accessible. Check that unrelated entries are unchanged.
2. Make only the management server unreachable. Restart the Mac and verify that `launchd` starts the agent and the cached block remains effective. Restore connectivity, remove the test rule, publish, wait for the ACK, and verify normal resolution.
3. In a separate test, target a disposable process with a unique name. Verify that the running process terminates, then release the rule and confirm that the process runs again. This behavior allows execution before termination.

## 5. Unload, remove, and verify

Restore the original profile and confirm the ACK. With the daemon **still active**, run the next check as the regular user from the repository root. Use the package version verified in step 3.

```bash
python3 -B -m deploy.lab_check macos --phase before-removal --recovery-confirmed --version 1.1.0 --baseline "${BASELINE:?Set BASELINE}"
```

Unload the daemon before cleaning the managed hosts section. Run each command separately and stop on error.

```bash
sudo launchctl bootout system /Library/LaunchDaemons/com.openems.agent.plist
sudo /usr/local/libexec/openems-agent cleanup-hosts --config /etc/openems/agent.json
```

Confirm that the service is unloaded and that `/etc/hosts` and both domain resolutions match the baseline. If anything differs, keep the binary and private state for recovery. Otherwise, verify package ownership and remove **only** the installed binary and daemon definition from the lab Mac.

```bash
sudo rm /usr/local/libexec/openems-agent /Library/LaunchDaemons/com.openems.agent.plist
```

```bash
python3 -B -m deploy.lab_check macos --phase after-removal --baseline "${BASELINE:?Set BASELINE}"
```

Keep private enrollment and state directories protected. A retained installer receipt can outlive the files. Confirm the absence of the process, binary, and service definition independently.

Record the OS and architecture, package hash, signing and notarization results, policy versions, ACKs, reboot, release, and restoration outcomes. Keep real identifiers, addresses, tokens, keychain details, and raw logs private. Review [macOS delivery limits](https://github.com/kenzofujimoto/openems-server/blob/main/deploy/macos/SUPPORT.md) and [release scope](releases.md) before reporting any acceptance result.
