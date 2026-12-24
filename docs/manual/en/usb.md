# Control USB storage

Use a VM with physical USB passthrough and a test drive with no important data. Windows Sandbox does not support this passthrough. Keep VM administration and recovery independent of the drive.

## Identify the device

1. Connect the drive to the VM. Verify that Windows can read a reference file and create a disposable file. Keep the reference file on the drive.
2. Go to **Policies → USB** and select `Piloto`. Under **USB inventory**, select the VM as the **Inventory device** and check the last collection time.
3. Identify the drive by manufacturer, product, and serial number when available. Record the default action and the existing rule order.

<figure markdown="span">
![USB control showing the default storage action and per-device rules](../images/en/usb.png)
<figcaption>USB · Sample data. Choosing an action from inventory creates or updates a rule at the top of the list for the entire group.</figcaption>
</figure>

## Test one drive while keeping other devices accessible

In a new group, leave **Default storage action** set to **Allow**. On the drive's row, select each action in turn. Check the selectors, choose **Publish policy → Confirm publication**, and wait for the ACK before each test.

| Step | Drive action | Check in the VM |
| --- | --- | --- |
| 1 | Read-only | Open the reference file. Creating another file should fail. |
| 2 | Block | Verify that Windows denies access to storage. |
| 3 | Allow | Repeat the read and write checks. Both should succeed. |

In **Events**, check the VM, time, and **USB set to read-only** and **USB blocked** events for the corresponding steps. If inventory is stale or the device is unsupported, stop the test. Avoid expanding the restriction to the whole group.

## Understand and remove an exception

The agent uses the first rule matching every populated selector. **VID** identifies the vendor and **PID** identifies the product. A rule with only those two values may match several identical drives. To distinguish one unit, check the serial number or instance ID under **Advanced selectors**.

The default action applies to storage without a matching rule. If the group already blocks storage, place a specific **Allow** exception above broader rules. Use **Move up** or **Move down** to adjust the order.

To restore the previous configuration, remove the test rule or restore its original values and position. Check the default action, publish, and verify read and write access after the ACK. The [physical USB test record](https://github.com/kenzofujimoto/openems-server/blob/main/validation/windows-v1-rc2-usb-attempt4-2026-12-22.json) includes release and removal checks.
