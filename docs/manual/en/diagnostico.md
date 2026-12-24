# Troubleshoot a policy and roll back changes

Start with one device. Compare the effective group, published version, and applied version. **Publish** saves a profile on the server. An **ACK** means the agent reported applying it. Verify the actual behavior on the device before closing the test.

## Identify the problem

| Symptom | Check | Next step |
| --- | --- | --- |
| The console asks you to sign in again | The session expired or the account changed in another tab | Sign in and check **Audit** for the publication before repeating a change. |
| The device is missing | Invitation lifetime and uses, server address, and `openems-agent` service | Verify [installation](windows.md) and connectivity before generating another invitation. |
| Unexpected group | Original group, priorities, and rule conditions | Review [automatic assignment](grupos.md) and any network location policy. |
| Version pending | Last contact, effective group, warnings, and **Events → Policy error** | Restore connectivity or resolve the reported incompatibility. Wait for the correct version's ACK. |
| Another administrator published | The draft is based on an older version | Record the intended change and select **Reload policy**. Reapply only that change to the current version. |
| The site still opens | Rule order, **Simple** and **Wildcard** coverage, cache, and existing connections | Repeat the [DNS query](dominios.md) and use a fresh browser session. |
| A category has no effect | Publication date, domain counts, category membership, and time zone | Check [list publication](categorias.md) and explicit exceptions. |
| No event appears | **Allow** action, active filters, cached query, or pending event batch | Repeat the query and allow time for delivery. To log without blocking, test **Monitor** in an authorized environment. |
| Certificate warning | Agent HTTPS mode, trust in the local root, and initial browser state | Stop the test, check the root registration, and restore the configuration. Keep TLS validation enabled. |

## Correlate the records

1. Under **Devices**, open the device and select **Open full details** to check agent status and [inventory](inventario.md).
2. In **Audit**, look for the `profile.publish` action, group, and version. This identifies the administrative change.
3. In **Events**, select the device, event type, and details. Compare the test time and occurrence count. Applications and prefetching can also generate DNS queries.
4. Each page displays up to 1,000 recent records. Exports respect the filters. Remove usernames, identifiers, internal domains, and credentials before sharing a report.

## Revert only your changes

- **Draft** — select **Discard changes**. Agents have received no update.
- **Published policy** — recover the previous values, check for newer changes by other administrators, and undo only the test change. Publish a new version and wait for the ACKs.
- **Offline device** — record the outstanding check. Once it reconnects, verify the applied profile and repeat the local test before closing the issue.

## End a Windows pilot

1. Lift the test restrictions and confirm that the agent applied the new version.
2. In **Devices**, open the machine and select **Generate uninstall code** if protection requires authorization. Store the single-use code securely.
3. Remove the agent through Windows Installer with the `UNINSTALLCODE` property when required. Keep the code out of command history and test evidence.
4. Check the MSI return code and confirm removal of the service, recovery task, and local certificate authority. Compare DNS, the `hosts` file, trusted roots, and Windows policies against the baseline.

If anything differs, keep a local record and investigate before reinstalling. The MSI may leave configuration and enrollment data on disk. See the [pilot recovery procedure](https://github.com/kenzofujimoto/openems-server/blob/main/docs/local-windows-pilot.md).
