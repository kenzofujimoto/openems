# Prepare groups and devices

This example assigns one test device to a fictional group named `Piloto`. Keep lab devices in a separate group to limit the impact of your changes.

## Publish the first profile

1. Sign in as an administrator and open **Policies → Web filter**.
2. Open **Group → New group**. Enter `Piloto` in **New group name** and select **Create group**.
3. Check the selected group. For a new pilot, leave the profile unrestricted and select **Publish policy**.
4. Review the first publication and select **Confirm publication**. You should see **No devices in group** at this stage.

The profile contains the group's rules. Publish the first profile before selecting the group as a destination. For a new machine, [generate an invitation and install the agent](windows.md). For an enrolled machine, follow the procedure below.

## Move an enrolled device

<figure markdown="span">
![Device list with search, group filters, and policy status](../images/en/devices.png)
<figcaption>Devices · Sample data. Check each device name and current group before moving it.</figcaption>
</figure>

1. In **Groups**, select **Move devices**. Search **Devices** by name or ID. Record the original group and applied version.
2. For one device, choose `Piloto` in the **Group** column. For several devices, select the rows, choose the destination under **Select a group**, and select **Move selected**.
3. Open the device record. Check its effective group and verify that the agent acknowledged the destination policy. If the device is offline, repeat the check when it reconnects.

A manual move creates a hostname rule with priority `1`. If devices share a hostname, check which devices the rule would affect before moving them.

**To undo the move**, restore the previous manual assignment. If a general rule assigned the device originally, delete only the individual rule you created under **Groups → Automatic rules**. Check the recalculated group and the applied policy.

## Assign devices by hostname

The **starts with** operator requires both the server and console changes from [PR #37](https://github.com/kenzofujimoto/openems-server/pull/37). Use two lab devices without manual assignments. The comparison is case-insensitive.

<figure markdown="span">
![New rule dialog with a device name prefix and a preview of one group change](../images/en/groups.png)
<figcaption>Groups · The simulated rule assigns FIN-LAPTOP-01 to Strict. For this exercise, choose the isolated Piloto group.</figcaption>
</figure>

1. Go to **Groups → Automatic rules → New rule**.
2. Under **If**, choose **Device name** and **starts with**. Enter `FIN-`. The rule should match `FIN-01` and exclude `LAB-01`.
3. Under **Then**, choose `Piloto` in **Move to group**. Check the preview to make sure only test devices would move.
4. In **Advanced options**, check the priority. Lower numbers take precedence. The first active rule that meets every condition determines the effective group.
5. Select **Save rule**. Check both devices under **Devices**, including the one you expected to exclude.

If you remove all conditions, the console asks you to confirm a global rule. Keep the hostname condition for this exercise.

To restore the previous state, remove the test rule or restore the original conditions. Check the recalculated groups and applied versions. [Investigate a pending acknowledgment](diagnostico.md) if needed.
