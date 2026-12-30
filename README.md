<div align="center">

<img src="docs/manual/brand/pulse.svg" width="58" alt="">

# OpenEMS

**Open-source endpoint management for Windows**

Manage web, application and USB policies from one console. See which devices applied each change.

[![CI](https://github.com/kenzofujimoto/openems/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/kenzofujimoto/openems/actions/workflows/ci.yml)
[![Security](https://github.com/kenzofujimoto/openems/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/kenzofujimoto/openems/actions/workflows/security.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-087e72)](LICENSE)

[**Explore OpenEMS**](https://kenzofujimoto.github.io/openems/product/) | [**Read the docs**](https://kenzofujimoto.github.io/openems/) · [Download Windows x64 · v1.0.0](https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0) · [Contribute](CONTRIBUTING.md) · [Discussions](https://github.com/kenzofujimoto/openems/discussions) · [Português](README.pt-BR.md)

</div>

![OpenEMS English console preview with simulated device health, policy coverage and recent activity](docs/manual/images/en/overview.png)

## Try the console

Run the demo with Node.js 24 and npm. It uses synthetic data and a simulated admin session. You can explore the interface without installing an agent or changing a device.

```sh
git clone https://github.com/kenzofujimoto/openems.git
cd openems/web
npm ci
npm run dev:mock
```

Open the local URL printed by Vite under `/panel/`. For a live lab, follow the [Docker quickstart](https://kenzofujimoto.github.io/openems/quickstart/) and [Windows installation guide](https://kenzofujimoto.github.io/openems/install-windows/).

## What can I do?

| Task | Guide |
| --- | --- |
| Enroll a pilot machine, assign devices by hostname and check the effective policy | [Groups and devices](https://kenzofujimoto.github.io/openems/groups/) |
| Search [inventory](https://kenzofujimoto.github.io/openems/inventory/) and customize the offline page for a group | [Block page editor](https://kenzofujimoto.github.io/openems/branding/) · Requires a newer agent than 1.0.0 for branding |
| Block a domain, check Chrome and Firefox, then restore access | [YouTube walkthrough](https://kenzofujimoto.github.io/openems/youtube-test/) |
| Schedule category restrictions and allow an exception | [Web filtering](https://kenzofujimoto.github.io/openems/categories/) |
| Review applications and restrict removable media | [Applications](https://kenzofujimoto.github.io/openems/applications/) · [USB storage](https://kenzofujimoto.github.io/openems/usb-storage/) |
| Prepare a ticket, review the change and check acknowledgements | [Automation CLI](docs/automation.md) |

## How it works

The React [console](web/) publishes a versioned policy to the [FastAPI server](app/). The [Rust agent](agent-rs/) fetches the policy and reports its applied version. Administrators can distinguish offline devices from failed updates. PostgreSQL stores persistent state and audit records. Redis delivers notifications.

| Platform | Current scope |
| --- | --- |
| Windows x64 | [v1.0.0](https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0) tested on Windows 11. The MSI is unsigned. Check the MSI hash before installation. [Windows 1.1.2 and the server image](docs/manual/en/releases.md) are still under review. |
| Linux | [Installation and acceptance in a VM](docs/manual/en/linux.md) · [Backend requirements](deploy/linux/SUPPORT.md). The 1.1.2 RPM completed lifecycle tests on Fedora 44 and AlmaLinux 10.3. Operational acceptance is pending. |
| macOS | [Installation and acceptance on a lab Mac](docs/manual/en/macos.md) · [Compatibility limits](deploy/macos/SUPPORT.md). A signed, notarized PKG and a physical Mac test are pending. |

The `main` branch can include features newer than the published installer. Check the [changelog](CHANGELOG.md), [acceptance matrix](ACCEPTANCE.md) and [pilot evidence](validation/console-web-pilot-2026-12-23.json) before deployment.

## Get involved

Browse the [engineering index](docs/README.md), [roadmap](ROADMAP.md) and [contribution guide](CONTRIBUTING.md). Use [GitHub Discussions](https://github.com/kenzofujimoto/openems/discussions) for questions. [Report security issues privately](SECURITY.md).

OpenEMS is an independent clean-room project with no affiliation to Fortinet. See the [interoperability specification](docs/reference/SPEC-INTEROP.md) for scope. Released under the [MIT license](LICENSE).
