# OpenEMS roadmap

[Released builds](CHANGELOG.md) · [Platform decision](docs/decisions/0001-desktop-platforms.md) · [Contributing](CONTRIBUTING.md) · [Discussions](https://github.com/kenzofujimoto/openems-server/discussions)

[View milestones on GitHub](https://github.com/kenzofujimoto/openems-server/milestones)

Work can proceed in parallel. Each milestone has its own release criteria. A package version identifies the source line. Check the [published releases](https://github.com/kenzofujimoto/openems-server/releases) for available downloads.

Pick one task, check for an [existing issue](https://github.com/kenzofujimoto/openems-server/issues) and describe your test environment in a draft pull request. Keep logs and deployment details private.

## v1.1.0 — Windows upgrade and group branding

- [ ] [**Verify upgrade from Windows 1.0.0**](https://github.com/kenzofujimoto/openems-server/issues/40)

  Install the candidate on a disposable Windows 11 machine. Preserve enrollment and effective rules across upgrade, restart and removal. Reinstall the previous build and confirm its policy.

- [ ] [**Validate offline branding with mixed agents**](https://github.com/kenzofujimoto/openems-server/issues/41)

  Test two groups, a PNG, a denied domain and a category in Edge, Chrome and Firefox. Check certificate trust, offline restart and restoration. Verify that 1.0.0 still enforces its rules.

- [ ] [**Freeze the release candidate**](https://github.com/kenzofujimoto/openems-server/issues/42)

  Record the source revision, hashes, installer inspection, SBOM and test receipts. Exclude private reports and internal upgrade fixtures from downloads.

**Release gate** — Promote the exact MSI and server image tested together. Verify SHA-256, the dependency inventory, signing status, rollback and the [release evidence](ACCEPTANCE.md).

## v1.2.0 — Linux pilot

- [ ] [**Qualify Debian and Ubuntu packages**](https://github.com/kenzofujimoto/openems-server/issues/43)

  Check DEB metadata and dependencies, install on a fresh systemd VM, enroll, reboot offline, restore connectivity, upgrade and uninstall. Verify retained state and clean DNS restoration.

- [ ] [**Exercise supported Linux policy controls**](https://github.com/kenzofujimoto/openems-server/issues/44)

  Test systemd-resolved, USBGuard and fapolicyd separately. Verify explicit failure for unsupported rules and conflicts. Keep input devices available.

- [ ] [**Qualify RPM installation and recovery**](https://github.com/kenzofujimoto/openems-server/issues/45)

  Inspect RPM contents, then exercise install, update, failure recovery and removal on Fedora and a RHEL-compatible VM. Record OS release and architecture.

**Release gate** — Accept each distribution and architecture separately. Require a clean VM snapshot and verified recovery of host settings before claiming enforcement.

## v1.3.0 — macOS pilot

- [ ] [**Validate the launchd compatibility agent**](https://github.com/kenzofujimoto/openems-server/issues/46)

  Build for both architectures. Verify enrollment, explicit host blocks, cached policy after reboot, service recovery, release and removal on a Mac.

- [ ] [**Qualify signed macOS distribution**](https://github.com/kenzofujimoto/openems-server/issues/47)

  Check binary and installer signatures, notarization and clean installation. Keep signing credentials outside the repository and preserve enrollment on rollback.

- [ ] [**Evaluate native policy extensions**](https://github.com/kenzofujimoto/openems-server/issues/48)

  Track Network Extension and Endpoint Security separately. Require the necessary entitlements and physical tests before enabling DNS, application or USB enforcement.

**Release gate** — Validate the package on Intel and Apple Silicon. Require verified distribution signing and notarization before public distribution. Document any capabilities still pending.

## v1.4.0 — Reviewed automation

- [ ] [**Constrain automation to approved groups**](https://github.com/kenzofujimoto/openems-server/issues/49)

  Extend the [ticket workflow](docs/automation.md) with group permissions, durable deduplication, expiry and a review bound to the exact proposed change.

- [ ] [**Provide read-only integration tools**](https://github.com/kenzofujimoto/openems-server/issues/50)

  Expose inventory, effective policy and acknowledgement status through documented API and MCP tools. Test access boundaries and redaction.

**Release gate** — Exercise a complete ticket with scoped credentials and an audit trail. Replayed, expired or unapproved changes must fail safely.

## v2.0.0 — Cross-platform operations

- [ ] [**Review changes across mixed fleets**](https://github.com/kenzofujimoto/openems-server/issues/51)

  Preview affected and incompatible devices by platform. Include pending and disconnected agents, partial results and rollback guidance.

- [ ] [**Publish the cross-platform validation matrix**](https://github.com/kenzofujimoto/openems-server/issues/52)

  Link each supported control to a repeatable test, tested package digest, supported OS versions and recovery procedure. Review both editions of the manual.

**Release gate** — Publish a tested capability matrix by OS, version and enforcement mode. Make unsupported features explicit in the console and API.
