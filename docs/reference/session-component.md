# Windows user session component

[Português (Brasil)](session-component.pt-BR.md) · [Documentation](../README.md)

The Windows service runs enforcement. The separate `openems-session.exe` process displays a tray icon and notices in each active console or RDP session. Closing the tray component leaves the service running.

## Lifecycle

- Every 15 seconds the service looks for active interactive sessions and starts missing components using the session user's token. This also covers sessions that were open during installation. A session-local mutex prevents duplicate instances.
- Only the service writes `session.json` alongside `state.json`. The component reads it every five seconds. The file contains the protection state, last server contact and up to 20 timestamped notices with increasing IDs. Keep notices limited to information needed by the user.
- The component tracks the last displayed ID in memory. At startup it only shows recent notices from the last minute. Users who turned off notifications may see only the icon.
- Normal service shutdown stops the components before MSI upgrade or removal. The component also handles Windows close and end-session messages. No component runs at the sign-in screen.

## Check behavior

In a disposable Windows lab, confirm the tray process appears after installation and returns within 30 seconds after being closed. Confirm a blocked application produces a notice. The diagnostic command `openems-session --print` reports the status and notices without opening the UI.

Use the [session harness](../../deploy/test-session-sandbox.ps1) to verify upgrade with a running component, actual reboot recovery and removal. Require MSI exit code 0 and verify that the component and executable are absent after removal. The [Portuguese design record](session-component.pt-BR.md) includes ACLs, process APIs, recovery events and trade-offs.
