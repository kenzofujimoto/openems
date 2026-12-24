# ADR 0001 — Share the agent core and qualify each desktop platform separately

Accepted for the [desktop roadmap](../../ROADMAP.md).

## Context

The same group may contain several operating systems, multiple agent versions and machines without a local DNS resolver. A successful package build says little about the policy a machine can enforce after reboot.

## Decision

Keep one Rust agent and one server protocol. Share enrollment, policy validation, cached policy, event reporting and acknowledgements. Keep privileged operations in platform-specific implementations. Use the canonical release number in `app/__init__.py` for package metadata. A candidate such as `v1.1.0-rc.1` uses numeric product version `1.1.0`. The internal next-patch fixture tests upgrades and stays out of downloads.

| Platform | First qualification target | Recovery to demonstrate |
| --- | --- | --- |
| Windows | Windows 11 x64, service and session component, MSI | Preserve registration and policy through upgrade. Restore managed DNS, browser settings and trust on removal. |
| Linux | Debian amd64 with systemd, then Ubuntu and RPM-based systems | Restore resolver settings and remove only managed USB and application rules. Retain enrollment on reinstall. |
| macOS | launchd with explicit hosts rules on Apple Silicon and Intel | Unload the service, remove the managed hosts section and preserve unrelated entries and private state. |

## Compatibility

Evaluate the actual operating mode and reported capabilities. A device that cannot enforce a mandatory control must not acknowledge it as applied. The block page is optional presentation. Older agents keep their built-in page and continue to enforce compatible web rules. Keep a test for that distinction.

## Alternatives and consequences

Separate agents would allow independent language choices but duplicate policy logic and require three implementations of every protocol fix. A single common feature set would simplify testing but lose useful native controls. Sharing the core requires explicit capability checks, native CI and separate acceptance evidence for each supported target.

Container tests can verify package contents and protocol behavior. Use disposable systems to prove installation, reboot, offline behavior and cleanup. A Windows pilot cannot qualify a Linux service or a macOS extension. Keep credentials, signing keys, invitation codes, host names and raw reports outside public artifacts.

Revisit this decision if the privilege model of a native extension requires an independent service or a separately versioned protocol.
