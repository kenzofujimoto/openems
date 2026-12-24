# Changelog

Changes are grouped by release. Items under Unreleased describe repository changes since the last tagged build.

## Unreleased

- English and Brazilian Portuguese console with searchable application and USB inventory tabs.
- Per-group offline block pages with a preview and optional PNG. Agents without branding support retain their built-in page and receive web rules.

- [Console navigation and policy review](https://github.com/kenzofujimoto/openems-server/pull/37) with a compact group filter, hostname prefix rules and protection against stale sessions.
- [Illustrated administrator guides](https://kenzofujimoto.github.io/openems-server/) and an [approval-based CLI](docs/automation.md) for simple web block requests.
- English and Brazilian Portuguese documentation, private vulnerability reporting and contribution forms.

## [1.0.0](https://github.com/kenzofujimoto/openems-server/releases/tag/v1.0.0) — 2026-12-23

- Windows x64 agent with MSI installation, inventory, group policy synchronization and acknowledgements.
- DNS filtering, HTTPS block pages, SafeSearch, application and USB controls.
- Windows lab and pilot verification, including installation, restart and removal. See the [release evidence](ACCEPTANCE.md) for platform limits and artifact identities.

The MSI was released without a distribution signature. Test-only upgrade fixtures do not represent published versions.
