# Inspect a device's inventory

Use inventory to identify an executable or USB device before changing a policy. The device record shows the agent's last collection. The current state may have changed since then.

## Check what the agent reported

1. Under **Devices**, search for the device by name or ID. Check the effective group and last contact time.
2. Open the device's side panel or select **Open full details**. In the full record, select **Inventory**. Find **Agent inventory** and check **Last collected**.
3. In the console merged into `main` through [PR #37](https://github.com/kenzofujimoto/openems-server/pull/37), expand **Applications** or **USB devices**. Check the application's version and path or the drive's manufacturer, product, and serial number.

## Find and inspect an item

!!! info "Development preview"
    The tabs, search, filters, and pagination below are under development on `feature/international-console`. The 1.0.0 MSI installs the agent independently of the console.

<figure markdown="span">
![Agent inventory showing the Applications and USB tabs, search field, Running filter, and pagination](../images/en/inventory.png)
<figcaption>Inventory · English preview with sample data. The first page shows 10 of 12 applications. Select Next to see the other two.</figcaption>
</figure>

| Tab | Searchable fields | Status filter |
| --- | --- | --- |
| **Applications** | Name, publisher, version, path, or SHA-256 | **Running** at the last collection |
| **USB** | Product, manufacturer, VID, PID, serial number, drive, class, or instance ID | **Connected** at the last collection |

1. Select a tab. The number on the tab is the total reported. When a tab has focus, use the left and right arrow keys to switch tabs.
2. In **Search applications**, enter part of the executable's name, such as `Sample.exe`. Select **Running** to see whether it was active at the last collection. For storage, use **Search USB** and optionally **Connected**.
3. Check the range of results. Each page shows up to ten items. Use **Previous** and **Next** to browse. Switching tabs clears the search and filter.
4. Select the row or **Details**. Compare the file's hash and path or the drive's instance ID. Select **Close** or press **Esc** to return.

## If an item is missing

Clear the status filter and search. Check the collection timestamp and confirm that the device has reconnected. An empty list may mean the agent has yet to report any items. Keep paths, names, and identifiers private when sharing evidence.

Inventory is read-only. To restrict an item, check the [target group](grupos.md) first, then use **Policies → [Applications](aplicativos.md)** or **Policies → [USB](usb.md)**. The restriction applies to the entire group.
