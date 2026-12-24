# Run a Windows pilot

[Português (Brasil)](local-windows-pilot.pt-BR.md) · [Documentation](README.md)

The Windows 1.0.0 x64 pilot covered Windows 11 Pro on a physical machine and Windows 11 Enterprise Evaluation in a VM. The server image used Linux amd64. For other editions or builds, record a separate result. Start with the [acceptance matrix](../ACCEPTANCE.md), [pilot evidence](../validation/windows-v1-rc2-pilot-2026-12-23.json) and [VM procedure](vm-acceptance-guide.md).

## Establish package identity

The native source was `bf380b2`. The [updated server image](../validation/windows-v1-rc2-panel-9703f56-2026-12-23.json) used `9703f56`. Check the eight entries in `schema_migrations` before upgrading an existing database. That image used CRLF for scripts 001–007 and LF for 008. Stop on a mismatch and investigate original files without rewriting migration history.

The tested MSI has no distribution signature. Compare it with the [candidate receipt](../validation/windows-v1-rc2-candidate-2026-12-21.json). The 1.0.1 fixture is exclusively for upgrade testing.

```powershell
Get-FileHash -LiteralPath .\openems-agent.msi -Algorithm SHA256
```

For the tested 1.0.0 MSI, require `2361976b6de6587bf698983ee5ed5b567355ae17db8a9c943b596c3a9e7aa2c9`. Stop if it differs. Later releases require their own receipt.

## Upgrade a registered endpoint

1. Confirm the existing server, identity, active modes, permissions, administrator access and authorized removal procedure.
2. Make a fresh protected backup of the previous MSI, installed executable, configuration, state, local authority, policies, DNS, hosts and both root stores. When UAC uses a different administrator, check the original user's context. Keep secrets, private material and raw logs out of Git.
3. Rehearse recovery in isolation with synthetic data. On the observed 0.1.0 installation, the cached MSI and installed executable differed. Recovery required authorized removal of the new version, reinstallation of the previous MSI and restoration of the saved executable, data and permissions. Direct downgrade was rejected.
4. After a real rehearsal reboot, verify the original hash, automatic service startup, policy acknowledgement, TLS and cleanup. Stop if backup or rehearsal is incomplete.
5. Upgrade while preserving enrollment. Verify identity, version, inventory, effective group and policy.

## Enroll a new machine

Use a lab server with dedicated PostgreSQL and Redis instances. Publish an empty profile to a dedicated group, check assignment rules and issue a single-use invitation. Preserve administrator and removal recovery access in a vault.

Back up work files. Record adapter DNS, the hosts file hash, LocalMachine and CurrentUser roots, application and USB policies. First reproduce policy release, MSI removal with exit code 0 and restoration of managed settings in the lab. Install the verified MSI with elevation. The [installer definition](../agent-rs/installer/openems-agent.wxs) describes `SERVER`, `INVITATION`, `VDOM` and `DEVID`.

## Observe and recover

Confirm the empty policy on a new machine. On an existing endpoint, preserve the original controls and confirm an equivalent policy. Apply one controlled test at a time. Wait for the ACK, verify local behavior and inspect the server event before moving on. Use the [web action matrix](web-filter-actions-acceptance.md) and [VM controls guide](vm-acceptance-guide.md).

Record installation flags. New installations can use `BLOCKPAGEHTTPS=1` for the HTTPS page and `DNSFILTER=1` for DNS filtering. Preserve previous modes on upgrades. Mode changes require another DNS, browser and removal test. After Windows restarts, recheck the service, inventory, effective policy, DNS and browser TLS trust.

1. Publish the policy release and wait for the machine's ACK.
2. Authorize removal for the pilot group or generate a single-use code. Keep the code out of command history and reports. Use Windows Installer with `UNINSTALLCODE` when required.
3. Require exit code 0. Verify removal of the service, watchdog, agent processes, managed DNS and firewall rules and the OpenEMS root. Compare the hosts file and both root sets against the baseline. Investigate external differences separately. The root equality requirement is exact.

## Reinstall without a new invitation

Schedule the temporary interruption of filtering. In the recorded pilot, the service, task and local authority were removed while configuration and state remained on disk. Verify file integrity and the server identity before reuse. Stop and recover from backup on any discrepancy.

The hosts-mode pilot reused the original `SERVER` and `BLOCKPAGE=1 BLOCKPAGEHTTPS=1`, without a new invitation. Keep DNS filtering and anti-bypass off if they were previously off. Verify the new HTTPS authority, absence of the old root, unchanged unrelated roots and the local page's trust chain. Require a fresh ACK, inventory on the same device record and both executable hashes matching the manifest.
