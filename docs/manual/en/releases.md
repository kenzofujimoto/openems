# Release notes

Check each component's version before following a procedure. The MSI identifies the Windows agent. The server and console may come from a different repository revision.

## OpenEMS 1.0.0

The [v1.0.0 tag](https://github.com/kenzofujimoto/openems-server/tree/v1.0.0) identifies the reference release of the agent, server, and console. Check the [downloads](https://github.com/kenzofujimoto/openems-server/releases) and compare the MSI's SHA-256 hash with the [package record](https://github.com/kenzofujimoto/openems-server/blob/v1.0.0/validation/windows-v1-rc2-candidate-2026-12-21.json).

- **Windows x64** — the physical pilot ran Windows 11 Pro. The VM ran Windows 11 Enterprise Evaluation. The MSI is unsigned.
- **Web filtering** — compare [simple blocking in hosts mode](youtube.md) with [categories in DNS mode](categorias.md).
- **Windows controls** — the [application](aplicativos.md) and [USB storage](usb.md) tests depend on features of the test environment. Check each procedure's prerequisites.

For a fresh installation, follow the [Windows guide](windows.md). When upgrading an enrolled device, preserve its identity and active modes and review the [recovery procedure](https://github.com/kenzofujimoto/openems-server/blob/main/docs/local-windows-pilot.md).

## Changes merged into main

[PR #37](https://github.com/kenzofujimoto/openems-server/pull/37) merged the console updates, hostname prefix assignment, and the approval workflow for automation. The server and console both need the corresponding changes to use **starts with** in [group rules](grupos.md). You can also [preview a request](api.md).

A change merged into `main` may appear in these guides before the next release package. Check the server revision if your interface differs from the screenshots.

## In development

The `feature/international-console` branch previews console language selection, [searchable inventory](inventario.md), and [block page branding](personalizacao.md). Details may change. These features fall outside the 1.0.0 MSI's scope.

See the [changelog](https://github.com/kenzofujimoto/openems-server/blob/main/CHANGELOG.md), [roadmap](https://github.com/kenzofujimoto/openems-server/blob/main/ROADMAP.md), and [acceptance matrix](https://github.com/kenzofujimoto/openems-server/blob/main/ACCEPTANCE.md) to track delivery and testing for each version.
