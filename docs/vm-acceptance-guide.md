# Verify application and USB controls in a disposable Windows VM

[Português (Brasil)](vm-acceptance-guide.pt-BR.md) · [Documentation](README.md)

Use a disposable Windows guest with USB passthrough and a blank test drive. These tests change device policies, Code Integrity and firewall rules. **Never run the controls harness or its enforcement scripts on the physical host.** Windows Sandbox did not provide the required USB passthrough or Code Integrity in this lab.

See the [current acceptance matrix](../ACCEPTANCE.md) before choosing packages. The [Portuguese lab record](vm-acceptance-guide.pt-BR.md) preserves the historical VMware hardware, ISO hash, guest preparation, troubleshooting and receipts. Its October and November package hashes identify those runs only.

## Prepare a clean snapshot

1. Verify an official Microsoft Windows 11 x64 evaluation ISO against the publisher's SHA-256. The reference VM used 2 vCPUs, 4 GB RAM, 80 GB disk, NAT and virtual TPM. Keep the VM encryption password private.
2. Disable automatic USB attachment. Install Windows and guest tools. Restart Windows and finish setup and pending updates.
3. Expose only an empty writable results directory called `OpenEMSResults`. Never share the checkout, credentials or `.env`. Use a fresh directory for each run.
4. Verify guest model, hypervisor, `C:\Windows\System32\CiTool.exe`, no pending reboot and no installed OpenEMS agent. Capture `clean-preflight-before-controls` after setup exits. Confirm the current VM identity before reverting. Preserve any evidence from previous runs first.

## Prepare inputs

From a clean checkout on the build host with C++ Build Tools and the native toolchain installed, run the packaging step for a new candidate.

```powershell
.venv\Scripts\python.exe tools\build_final_acceptance.py
```

This prepares the production and upgrade MSIs, manifests and input directories in `.venv/sandbox-acceptance/`. A rebuild needs its own acceptance. If validating a frozen candidate, retain its verified MSI bytes and record both the native source and harness revisions. Verify embedded scripts, build inputs and all digests.

Create a read-only ISO with the appropriate `applications-input` or `usb-input` folder and a sanitized receipt. Record its SHA-256. Attach it to the guest and verify the drive letter.

## Run one scenario per guest

Restore the clean snapshot and repeat the preflight before **each** run. Only attest the disposable marker after checking the guest and input. Inside the guest, open elevated PowerShell. Replace `D:` if the ISO mounted elsewhere.

```powershell
$ErrorActionPreference = 'Stop'
if ((Get-CimInstance Win32_ComputerSystem).Model -notlike 'VMware*') { throw 'Check the lab VM' }
New-Item -ItemType Directory C:\openems-input, C:\openems-results | Out-Null
Copy-Item D:\applications-input\* C:\openems-input -Recurse
New-Item -ItemType File -Path C:\openems-disposable-vm.txt -Value 'OPENEMS DISPOSABLE USB ACCEPTANCE'
powershell.exe -NoProfile -File C:\openems-input\test-controls-sandbox.ps1 -Kind Applications -DisposableVm -OutputDirectory C:\openems-results
```

For USB, repeat preparation from the clean snapshot using `usb-input` in place of `applications-input`. Attach the disposable drive to the guest manually and verify its identity and letter. Replace the **last** line above with the command below. Use `E:` only if that is the confirmed removable test drive.

```powershell
powershell.exe -NoProfile -File C:\openems-input\test-controls-sandbox.ps1 -Kind USB -DisposableVm -PhysicalDrive E: -OutputDirectory C:\openems-results
```

If guest policy prevents launching the verified harness, use your approved lab launch procedure. Leave host protections intact. The harness checks virtualization, attestation and drive eligibility. Follow its physical reinsertion prompts. Copy the output from `C:\openems-results` to `\\vmware-host\Shared Folders\OpenEMSResults` before reverting.

## Decide whether the run passed

- Require `passed: true`, no cleanup errors, no timeouts and no remaining service. Missing capabilities, a rejected ACK or a pending reboot are incomplete results.
- **Applications** must report hashes, enforce executable-specific networking while the control copy connects and prevent first writes by both original and renamed binaries. Test hash and guest-only signed publisher controls. Verify release and preservation of unrelated policies.
- **USB** must honor the VID/PID/serial exception, block the correct instance and allow reads while denying writes under read-only policy. Verify the server event, release and physical canary after removal.
- **Catalog** must acknowledge absent optional applications, enforce present ones and remove the managed policy when none remain. Verify the hourly `optional_checked_at` check after installing a missing app. Check both network denial and process termination. See the [recorded catalog run](../validation/catalog-vm-ec50572-acceptance-review-2026-11-06.json).

Keep the original reports private. Publish sanitized receipts with the run date, source revisions and MSI digests. Confirm release ACK and normal MSI removal with code 0, no agent, watchdog, managed NRPT rules or policies, then power down the guest. Preserve failed runs for diagnosis.

## Browser trust baseline

In the [recorded Chrome and Firefox run](../validation/browser-trust-ec50572-final-2026-11-21.json), control and candidate guests performed ordinary HTTPS requests to `valid.r1.roots.globalsign.com` and `identrust-commercial-ov-valid.identrustssl.com` before baseline collection. Windows populated two additional trusted roots. TLS verification stayed enabled throughout.

Read LocalMachine and CurrentUser from the same account and session at baseline, ready, after Chrome, after Firefox, before removal and after removal. Identify the agent's root at readiness. Require exact equality of each final root set with its own baseline. The observed count changed from 22 to 23 and back to 22. Matching counts alone cannot establish matching identities. This browser run used the extracted executable with a loopback policy fixture. See the [separate uninstall and reboot evidence](../validation/windows-session-ec50572-review-2026-11-09.json).
