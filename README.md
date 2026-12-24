<div align="center">

<img src="docs/manual/shield.svg" width="58" alt="">

# OpenEMS

**Open-source endpoint management for Windows**

Manage web, application and USB policies from one console. See which devices applied each change.

[![CI](https://github.com/kenzofujimoto/openems-server/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/kenzofujimoto/openems-server/actions/workflows/ci.yml)
[![Security](https://github.com/kenzofujimoto/openems-server/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/kenzofujimoto/openems-server/actions/workflows/security.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-087e72)](LICENSE)

[**Read the docs**](https://kenzofujimoto.github.io/openems-server/) · [Download](https://github.com/kenzofujimoto/openems-server/releases) · [Contribute](CONTRIBUTING.md) · [Discussions](https://github.com/kenzofujimoto/openems-server/discussions) · [Português](README.pt-BR.md)

</div>

![OpenEMS English console preview with simulated device health, policy coverage and recent activity](docs/manual/images/en/overview.png)

## Try the console

Run the demo with Node.js 24 and npm. It uses synthetic data and a simulated admin session. You can explore the interface without installing an agent or changing a device.

```sh
git clone https://github.com/kenzofujimoto/openems-server.git
cd openems-server/web
npm ci
npm run dev:mock
```

Open the local URL printed by Vite under `/panel/`. For a live lab, follow the [Docker quickstart](https://kenzofujimoto.github.io/openems-server/quickstart/) and [Windows installation guide](https://kenzofujimoto.github.io/openems-server/install-windows/).

## What can I do?

| Task | Guide |
| --- | --- |
| Enroll a pilot machine, assign devices by hostname and check the effective policy | [Groups and devices](https://kenzofujimoto.github.io/openems-server/groups/) |
| Search [inventory](https://kenzofujimoto.github.io/openems-server/inventory/) and customize the offline page for a group | [Block page editor](https://kenzofujimoto.github.io/openems-server/branding/) · Requires a newer agent than 1.0.0 for branding |
| Block a domain, check Chrome and Firefox, then restore access | [YouTube walkthrough](https://kenzofujimoto.github.io/openems-server/youtube-test/) |
| Schedule category restrictions and allow an exception | [Web filtering](https://kenzofujimoto.github.io/openems-server/categories/) |
| Review applications and restrict removable media | [Applications](https://kenzofujimoto.github.io/openems-server/applications/) · [USB storage](https://kenzofujimoto.github.io/openems-server/usb-storage/) |
| Prepare a ticket, review the change and check acknowledgements | [Automation CLI](docs/automation.md) |

## How it works

The React [console](web/) publishes a versioned policy to the [FastAPI server](app/). The [Rust agent](agent-rs/) fetches the policy and reports its applied version. Administrators can distinguish offline devices from failed updates. PostgreSQL stores persistent state and audit records. Redis delivers notifications.

| Platform | Current scope |
| --- | --- |
| Windows x64 | [v1.0.0](https://github.com/kenzofujimoto/openems-server/releases/tag/v1.0.0) tested on Windows 11. The MSI is unsigned. Verify release hashes before using a disposable test machine. |
| Linux | [Installation and acceptance in a VM](docs/manual/en/linux.md) · [Backend requirements](deploy/linux/SUPPORT.md). Operational acceptance is pending. |
| macOS | [Installation and acceptance on a lab Mac](docs/manual/en/macos.md) · [Compatibility limits](deploy/macos/SUPPORT.md). Network Extension and Endpoint Security remain open. |

The `main` branch can include features newer than the published installer. Check the [changelog](CHANGELOG.md), [acceptance matrix](ACCEPTANCE.md) and [pilot evidence](validation/console-web-pilot-2026-12-23.json) before deployment.

## Get involved

Browse the [engineering index](docs/README.md), [roadmap](ROADMAP.md) and [contribution guide](CONTRIBUTING.md). Use [GitHub Discussions](https://github.com/kenzofujimoto/openems-server/discussions) for questions. [Report security issues privately](SECURITY.md).

OpenEMS is an independent clean-room project with no affiliation to Fortinet. See the [interoperability specification](docs/reference/SPEC-INTEROP.md) for scope. Released under the [MIT license](LICENSE).
