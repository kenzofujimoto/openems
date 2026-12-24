# Restrict applications on Windows

Use a disposable VM with Windows App Control (WDAC) support, a recoverable snapshot, and a group containing only that VM. Prepare a harmless executable built for this test. Avoid system utilities, remote access tools, and recovery software.

## Choose an action

| Goal | Where to configure it | What to observe |
| --- | --- | --- |
| Prevent a known file from launching | **Inventory → Block hash** | The file and an identical renamed copy have the same SHA-256 hash. |
| Prevent an application from connecting to the network | **Inventory → Block network** | The process starts but cannot connect from the selected executable path. |
| Stop a process by name | **Advanced → Processes to terminate** | The agent stops the process when detected. Some code may run before termination. |

<figure markdown="span">
![Application control showing the Catalog, Inventory, and Advanced tabs](../images/en/apps.png)
<figcaption>Applications · The simulator opens on Catalog. Select Inventory to choose a sample file. A published rule applies to the entire group.</figcaption>
</figure>

## Test a hash block

1. Before adding a rule, verify that the program and a renamed copy both open in the VM. Close both. Record the result and check the snapshot.
2. In **Policies → Applications**, choose `Piloto`. Open **Inventory** and check **Inventory device**. Wait for the VM to report its inventory.
3. Find the sample by name and path. Expand **Publisher and SHA-256**. If the hash is unavailable, wait for a valid inventory update.
4. Select **Block hash**. Under **Advanced → Execution rules**, check the hash and the local sample path.
5. Select **Publish policy → Confirm publication**. Wait for the ACK and check for errors or a restart request.
6. Try opening both the original file and the copy. Windows should prevent both from starting. In **Events**, filter by VM and review application policy records.

**To roll back**, remove the test rule under **Advanced**, publish, and wait for the ACK. Verify that both files open again. Complete any pending restart before ending the test.

## Test only network access

Once you restore execution, choose a sample that connects to a controlled test service. Verify the initial connection. Select **Inventory → Block network** and check the path under **Advanced → Applications without network access**. Publish and wait for the ACK.

The application should start but fail to reach the service. To rule out a service outage, try the same connection from another authorized application. Remove only the path you added, republish, and verify that connectivity returns.

The [VM procedure](https://github.com/kenzofujimoto/openems-server/blob/main/docs/vm-acceptance-guide.md) and [application test record](https://github.com/kenzofujimoto/openems-server/blob/main/validation/windows-v1-rc2-applications-attempt5-2026-12-22.json) describe the acceptance scenarios. Windows Sandbox lacks the Code Integrity environment used in this test.
