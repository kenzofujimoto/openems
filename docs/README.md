# OpenEMS documentation

[Português](README.pt-BR.md) · [Project](../README.md) · [Contribute](../CONTRIBUTING.md) · [Report a vulnerability](../SECURITY.md)

Start with the [illustrated administration guide](https://kenzofujimoto.github.io/openems-server/). Follow a test device from [group assignment](manual/en/grupos.md) to [inventory](manual/en/inventario.md), then verify a [YouTube block](manual/en/youtube.md) and [category exceptions](manual/en/categorias.md).

Guide source · [English](manual/en/index.md) · [Português](manual/index.md)

## Operations and verification

| Task | English | Português |
| --- | --- | --- |
| Prepare a Windows pilot and recovery plan | [EN](local-windows-pilot.md) | [PT-BR](local-windows-pilot.pt-BR.md) |
| Evaluate Linux installation and recovery in a VM | [EN](manual/en/linux.md) | [PT-BR](manual/linux.md) |
| Evaluate compatibility mode on a lab Mac | [EN](manual/en/macos.md) | [PT-BR](manual/macos.md) |
| Verify USB and application controls in a VM | [EN](vm-acceptance-guide.md) | [PT-BR](vm-acceptance-guide.pt-BR.md) |
| Compare browser and VM checks on a second machine | [EN](second-machine-acceptance.md) | [PT-BR](second-machine-acceptance.pt-BR.md) |
| Test web actions and event delivery | [EN](web-filter-actions-acceptance.md) | [PT-BR](web-filter-actions-acceptance.pt-BR.md) |
| Simulate, approve and confirm an IT ticket | [EN](automation.md) | [PT-BR](automation.pt-BR.md) |
| Run local security checks | [EN](security-tooling.md) | [PT-BR](security-tooling.pt-BR.md) |

For Windows 1.0.0, check the [release receipt](../validation/windows-v1-rc2-candidate-2026-12-21.json), [updated server image](../validation/windows-v1-rc2-panel-9703f56-2026-12-23.json), [physical pilot](../validation/windows-v1-rc2-pilot-2026-12-23.json) and [web filtering results](../validation/console-web-pilot-2026-12-23.json). Review the [acceptance matrix](../ACCEPTANCE.md) before applying older lab instructions to a new build.

## Component references

| Task | English | Português |
| --- | --- | --- |
| Understand endpoint and operator APIs | [EN](reference/SPEC-INTEROP.md) | [PT-BR](reference/SPEC-INTEROP.pt-BR.md) |
| Check the local HTTPS page and trust chain | [EN](reference/https-blockpage.md) | [PT-BR](reference/https-blockpage.pt-BR.md) |
| Select a policy by network location | [EN](reference/network-locations.md) | [PT-BR](reference/network-locations.pt-BR.md) |
| Understand Windows session notifications | [EN](reference/session-component.md) | [PT-BR](reference/session-component.pt-BR.md) |
| Set domain precedence and import CSV | [EN](ordered-domain-rules.md) | [PT-BR](ordered-domain-rules.pt-BR.md) |
| Map categories and apply exceptions | [EN](web-filter-compatibility.md) | [PT-BR](web-filter-compatibility.pt-BR.md) |

- [Web action contract](web-filter-actions-contract.md) and [category source audit](category-source-audit.md)
- [Windows application control](reference/application-control.md) and [USB storage](reference/usb-control.md)
- [Browser extension](../browser-extension/README.md), [reference agent](../agent/README.md) and [lab notes](operations/LAB-CAPTURE.md)
- [Linux](../deploy/linux/SUPPORT.md) · [macOS](../deploy/macos/SUPPORT.md)

## Preview the manual

Run these commands at the repository root in an active Python virtual environment. The [publication workflow](../.github/workflows/manual.yml) checks pull requests and deploys from the main branch.

```shell
python -m pip install -r requirements-docs.txt
python -m mkdocs serve
```

## History and design plans

Use the [current roadmap](../ROADMAP.md), [changelog](../CHANGELOG.md) and [latest handoff](../HANDOFF.md) for current decisions. Original reports and plans below retain their source language and reflect the versions available at the time.

- [Browser validation](history/BROWSER-VALIDATION.md) · [Chrome and Firefox on Windows](history/host-browser-acceptance.md)
- [Security review](security-review-2026-10-27.md) · [Windows controls investigation](history/CODEX-FIX-BRIEF.md)
- [Windows CI remediation](history/windows-ci-remediation.md) · [Earlier handoffs](history/handoff-through-2026-11-17.md)

### Desktop milestones

- [Desktop roadmap v2](history/plans/roadmap-v2.md)
- [Early improvement plan](history/plans/improvement-plan.md)
- [Desktop milestones](history/plans/desktop-roadmap-completion.md)
- [Console scope](history/plans/panel-completion.md)
- [Server scope](history/plans/server-completion.md)
- [Linux and macOS scope](history/plans/platform-support.md)
- [Windows candidate review](history/plans/windows-release-completion.md)
- [Windows 1.0 launch plan](history/plans/windows-v1-release.md)

### DNS and web policy

- [Installer and block page](history/plans/PLAN-installer-blockpage.md)
- [Local DNS resolver](history/plans/dns-resolver.md)
- [SafeSearch and schedules](history/plans/dns-safesearch-schedules.md)
- [DNS anti-bypass](history/plans/dns-anti-bypass.md)
- [Web categories](history/plans/web-categories.md)
- [Block events](history/plans/web-block-log.md)
- [Allow, block and monitor](history/plans/web-filter-actions-plan.md)
- [Domain rule editor](history/plans/domain-rules-table-plan.md)
- [Browser QA contract](history/plans/browser-qa-contract-plan.md)

### Windows controls

- [Application catalog](history/plans/app-catalog-plan.md)
- [Tamper protection](history/plans/tamper-protection.md)
- [USB test lifecycle](history/plans/usb-backend-lifecycle-plan.md)
- [Two WDAC hash scenarios](history/plans/wdac-dual-scenario-hash-plan.md)
- [WDAC catalog scope](history/plans/windows-wdac-catalog-scan-plan.md)
- [WDAC latency](history/plans/windows-wdac-latency-plan.md)
- [WDAC denial code 4551](history/plans/windows-wdac-refusal-code-plan.md)

### Acceptance diagnostics

- [Inventory timing in CI](history/plans/inventory-ci-budget-plan.md)
- [Application test diagnostics](history/plans/applications-probe-observability-plan.md)
- [Catalog test startup](history/plans/catalog-fixture-startup-plan.md)
- [Guest reports and WDAC events](history/plans/catalog-guest-observation-plan.md)
- [Local enforcement diagnostics](history/plans/catalog-local-enforcement-diagnostics-plan.md)
- [Catalog network baseline](history/plans/catalog-network-baseline-order-plan.md)
- [Catalog cleanup evidence](history/plans/catalog-cleanup-evidence-plan.md)

## Architecture decisions

- [0001 — Desktop agent and platform acceptance](decisions/0001-desktop-platforms.md)
