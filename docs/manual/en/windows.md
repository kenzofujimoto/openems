# Install and enroll the Windows agent

This guide covers a fresh installation of **OpenEMS 1.0.0 x64** on Windows 11 Pro or Enterprise Evaluation. If the machine is already enrolled, preserve its identity and active modes. Follow the [upgrade and recovery procedure](https://github.com/kenzofujimoto/openems-server/blob/main/docs/local-windows-pilot.md).

## Prepare the machine

1. Use a lab VM with administrator access, a restore point or snapshot, and a way to recover local access. Confirm that you can authorize an uninstall.
2. Record each adapter's DNS settings, the `hosts` file state, the trusted roots for the user and machine, and the application and USB policies. Store this baseline securely for comparison after removal.
3. Check that the [Piloto group](grupos.md) has a published profile with no restrictions. Review automatic rules and verify that Windows can reach the server's HTTPS origin.
4. Obtain the MSI from [project releases](https://github.com/kenzofujimoto/openems-server/releases) or the server operator. If using a configured package, verify the MSI after extraction and before running the script.

```powershell
Get-FileHash -LiteralPath .\openems-agent.msi -Algorithm SHA256
```

Compare the result with the production MSI hash in the [1.0.0 release record](https://github.com/kenzofujimoto/openems-server/blob/main/validation/windows-v1-rc2-candidate-2026-12-21.json). Stop if the hashes differ. The MSI for this release is unsigned.

## Choose an installation method

In **Settings → Invitations and Windows installer** (**Configurações → Convites e instalador Windows** in the Portuguese console), set **Invitation group** to `Piloto`, **Maximum uses** to `1`, and **Lifetime in seconds** to `3600` for one hour. Choose **one** of the following methods.

### Enroll with a configured package

If the server has an MSI and a public URL, select **Download configured package**. The ZIP already contains an invitation. Extract the files to a protected folder, verify the MSI hash, and run `.\install.ps1` as an administrator. Remove all copies of the package and script containing the invitation when you finish.

The package supplies the server, invitation, and group to the installer. For the category and HTTPS block page exercises, use the explicit settings below on a new machine.

### Enable DNS filtering and the HTTPS block page

!!! warning "Choose the mode before installation"
    Use a fresh, isolated VM. With version 1.0.0, omitting `DNSFILTER` during an upgrade preserves the previous mode. Avoid switching an enrolled machine temporarily between `hosts` and DNS filtering.

1. Select **Generate invitation**. Use **Copy invitation** and save it in a vault immediately. The value disappears when you select **Hide invitation** or leave the page.
2. In an elevated session in the MSI directory, configure deployment with the properties below. Use an installation mechanism that protects the invitation. Keep it out of command history, installer logs, and tickets.
3. Run the installation with Windows Installer. HTTPS mode installs a local certificate authority to serve the block page. Use it only in an authorized environment.

| MSI property | Value for this exercise |
| --- | --- |
| `SERVER` | The server origin, for example `https://ems.example.org`. Substitute your server's address without `/panel/`. |
| `INVITATION` | Single-use invitation supplied to the installer by the operator |
| `VDOM` | `Piloto`, the group specified in the invitation |
| `DNSFILTER` | `1` to filter DNS queries |
| `BLOCKPAGEHTTPS` | `1` to enable both HTTPS and HTTP block pages |

## Verify enrollment

```powershell
Get-Service -Name openems-agent
```

Wait for **Running**. In **Devices**, find the machine and check its inventory, effective group, and applied version. The agent acknowledgment (**ACK**) must match the published profile. Restart the VM and recheck the service, DNS resolution, and browser trust.

If the invitation expires, revoke it if it still appears active and generate another. Revoking an invitation preserves completed enrollments. If the ACK is missing, [troubleshoot policy delivery](diagnostico.md) before [blocking your first domain](dominios.md).
