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

## 1.1.0 candidate and upcoming milestones

The candidate packaging workflow reads its version from `app/__init__.py`. A package labeled `1.1.0` identifies the Windows cycle's reference version. Operational acceptance and distribution approval require separate decisions.

| Target | Planned scope |
| --- | --- |
| 1.1 | Windows and candidate validation |
| 1.2 | [Linux in a VM](linux.md), including service and recovery checks |
| 1.3 | [macOS in a lab](macos.md), including signature, installation, and removal checks |
| 1.4 | [Automation](api.md) |
| 2.0 | Functional parity across platforms, subject to feature-level tests |

These targets describe the planned sequence. Check the results for each platform before applying a policy.

## After 1.0.0

The current console includes language selection and [searchable inventory](inventario.md). [Block page branding](personalizacao.md) also requires a compatible agent. The 1.0.0 MSI uses its built-in page.

See the [changelog](https://github.com/kenzofujimoto/openems-server/blob/main/CHANGELOG.md), [roadmap](https://github.com/kenzofujimoto/openems-server/blob/main/ROADMAP.md), and [acceptance matrix](https://github.com/kenzofujimoto/openems-server/blob/main/ACCEPTANCE.md) to track delivery and testing for each version.
