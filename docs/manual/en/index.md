# Manage your endpoints

Enroll a Windows device, apply a policy to a test group, and verify the result on the device and the server. To evaluate other platforms, use the [Linux](linux.md) and [macOS](macos.md) lab guides.

<div class="grid cards" markdown>

-   :material-monitor-dashboard:{ .lg .middle } **Explore the console**

    ---

    Try the console with sample data or start a lab server.

    [Open the console →](inicio.md)

-   :material-laptop:{ .lg .middle } **Enroll a device**

    ---

    [Prepare a group](grupos.md), generate an invitation, and check the inventory the agent reports.

    [Install on Windows →](windows.md)

-   :material-web:{ .lg .middle } **Block your first site**

    ---

    Publish a DNS rule, check the response, and restore access.

    [Block a domain →](dominios.md)

-   :material-text-box-search-outline:{ .lg .middle } **Investigate a failure**

    ---

    Check the policy version, find the event, and restore the previous settings.

    [Troubleshoot and roll back →](diagnostico.md)

</div>

## Which version am I using?

| Component | Coverage |
| --- | --- |
| Windows agent **1.0.0 x64** | Stable reference version. The pilot ran on Windows 11 Pro and the VM ran Enterprise Evaluation. The MSI is unsigned. |
| Console on `main` | The console includes the changes merged in [PR #37](https://github.com/kenzofujimoto/openems-server/pull/37). The MSI version identifies the agent. The server and console may use different versions. |
| Current source | [Search inventory](inventario.md) in the console. To [customize the block page](personalizacao.md), use an agent that supports group branding. |
| Test examples | The exercises adapt acceptance tests. Screenshots use fictional data. Repeat each test in your own environment to verify enforcement. |

Check the [release packages](https://github.com/kenzofujimoto/openems-server/releases) and [acceptance matrix](https://github.com/kenzofujimoto/openems-server/blob/main/ACCEPTANCE.md) before choosing a version. Screenshots in this edition show the English console with simulated data. The simulator uses the groups `Default` and `Strict`. In the exercises, use your own test group, called `Piloto` here.

## More tasks

- [Schedule a category restriction](categorias.md) or [block YouTube and test exceptions](youtube.md).
- [Block an application by hash](aplicativos.md) or [test a read-only USB drive](usb.md).
- [Query the API and preview a request](api.md) or [contribute to the project](contribuicao.md).
- [Set up a development environment](desenvolvimento.md) or [read the release notes](releases.md).

Search for terms such as `ACK`, `invitation`, or `googlevideo.com`. To keep a copy of a procedure, open the page and press **Ctrl+P** to print it or save a PDF with the captions.
