# Test categories and schedules

The agent can allow, monitor, or block a DNS query based on the domain's category. Use a device in DNS mode, a test group, and a domain that belongs to exactly one published category.

## Check the lists

In **Policies → Web filter → Categories**, check the publication date and domain counts. If a list is empty or out of date, fix the publication before testing.

UT1 updates are optional in the Docker Compose lab. The operator should verify the source and terms of use, set `OPENEMS_UT1_URL` to the HTTPS address of the list archive, and start the service from the project root.

```bash
docker compose --profile categories up -d categories
docker compose --profile categories ps
```

Wait for the first publication. Check that the category appears in the console and the agent received the data. If a required list is missing or invalid, investigate the ACK before proceeding.

## Verified Windows Sandbox example

On December 23, 2026, the lab ran the production 1.0.0 MSI in a disposable Windows environment. A test server provided three lists from the same UT1 update. The agent used its local DNS resolver and HTTPS block page. The physical machine stayed in `hosts` mode.

1. Under **Web filter → Categories**, select **Block** for **Games**, **Shopping**, and **Audio and video**.
2. Under **Domains**, create a **Simple** rule to **Allow** `store.steampowered.com`. Review the other rules and their order. Publish and wait for acknowledgment.
3. Test the following addresses. The blocked A query returned `127.0.0.1` in the lab. The response can differ depending on the blocking mode.

| Address | Verified result |
| --- | --- |
| `steamcommunity.com` | Games category block and trusted HTTPS block page |
| `api.steampowered.com` | Block and Games event |
| `www.ebay.com` | Block, trusted HTTPS block page, and Shopping event |
| `www.youtube.com` | Block, trusted HTTPS block page, and Audio and video event |
| `www.googlevideo.com` | Blocked DNS query |
| `store.steampowered.com` | Normal resolution through the exception |
| `example.org` | Normal resolution as a control |

```powershell
Resolve-DnsName www.youtube.com -Type A -DnsOnly -NoHostsFile
Resolve-DnsName store.steampowered.com -Type A -DnsOnly -NoHostsFile
```

Use the system resolver. Under **Events**, check the category and device. Allow for a reporting delay if an event is missing. To roll back, restore the original actions and remove only the test exception. Publish again and verify the results.

The automated run completed 11 checks, including the integrity of the Games cache and restoration of DNS, trust settings, and the `hosts` file after uninstall. Windows Installer returned `0`. You can remove a rule while keeping the agent installed.

The lists come from [Université Toulouse Capitole](https://dsi.ut-capitole.fr/blacklists/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Classifications may change between updates.

## Compare the three actions

1. Select `Piloto` and record the current settings. Use a profile without exceptions for the domain and leave **Monitor all domains observed through DNS** off.
2. Select the action on the category row. Select **Publish policy → Confirm publication** and wait for the ACK.
3. Repeat the [DNS query](dominios.md) for the test domain and filter **Events** by device. Repeat for each action in the table, recording the time of each attempt.

| Action | Expected DNS result | Expected event for the query |
| --- | --- | --- |
| Allow | Normal access | No browsing event |
| Monitor | Normal access | Domain monitored |
| Block | Access denied | Website blocked |

If several categories match, **Block** takes precedence over **Monitor**, followed by **Allow**. A matching rule in **Domains** takes precedence over categories and schedules.

## Restrict access during a time window

1. Set the permanent category action back to **Allow**. Under **Schedules**, enter the `America/Sao_Paulo` time zone and select **Add schedule**.
2. Leave only Monday selected, set the start to **08:00** and the end to **18:00**, and choose **Block** for the category in that window.
3. Publish and wait for the ACK. On the same device, compare queries for the same domain inside and outside the window. For a short test, adjust the day and times before publishing.

The start is inclusive and the end is exclusive. In this example, Monday at 17:59 falls inside the window and 18:00 falls outside it. Active windows add restrictions to permanent rules. Permanent blocks remain in effect after the window closes.

**To roll back**, select **Remove schedule**, restore the category and monitoring settings, publish, and repeat the query after the ACK.

This exercise combines the [acceptance matrix](https://github.com/kenzofujimoto/openems-server/blob/main/docs/web-filter-actions-acceptance.md), [web action tests](https://github.com/kenzofujimoto/openems-server/blob/main/tests/test_web_actions.py), and [schedule boundary tests](https://github.com/kenzofujimoto/openems-server/blob/main/tests/test_policy_schedules.py).
