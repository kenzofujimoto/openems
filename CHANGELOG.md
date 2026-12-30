# Changelog

Changes are grouped by release. Items under Unreleased describe repository changes since the last tagged build.

## Unreleased

The [Windows 1.0.0 release](https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0) remains the download for Windows x64. The 1.1.2 MSI and server image are under review. Linux and macOS packages have separate acceptance criteria.

- Windows candidate 1.1.2 uses the Relay icon in Installed apps, the executable files and the notification area. The service identifier remains unchanged.
- The panel uses slim scrollbars in light and dark themes and respects system high contrast.
- Linux lab packages verify active DNS routing and clean up the managed route on stop. The [RPM lifecycle tests](docs/manual/en/linux.md) cover a build that preserves the existing SELinux context when replacing `/etc/hosts` and handles inactive `systemd-resolved` in hosts mode.
- English and Brazilian Portuguese console with searchable application and USB inventory tabs.
- Per-group offline block pages with a preview and optional PNG. Agents without branding support retain their built-in page and receive web rules.
- [Console navigation and policy review](https://github.com/kenzofujimoto/openems/pull/37) with a compact group filter, hostname prefix rules and protection against stale sessions.
- [Illustrated administrator guides](https://kenzofujimoto.github.io/openems/) and an [approval-based CLI](docs/automation.md) for simple web block requests.
- English and Brazilian Portuguese documentation, private vulnerability reporting and contribution forms.

## [1.0.0](https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0) — 2026-12-23

- Windows x64 agent with MSI installation, inventory, group policy synchronization and acknowledgements.
- DNS filtering, HTTPS block pages, SafeSearch, application and USB controls.
- Windows lab and pilot verification, including installation, restart and removal. See the [release evidence](ACCEPTANCE.md) for platform limits and artifact identities.

The MSI was released without a distribution signature. Test-only upgrade fixtures do not represent published versions.
