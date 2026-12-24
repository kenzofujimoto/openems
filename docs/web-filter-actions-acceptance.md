# Verify web actions

[Português (Brasil)](web-filter-actions-acceptance.pt-BR.md) · [Documentation](README.md)

Use a disposable guest or designated test endpoint, matching console, server and agent revisions and the normal migration process including `008_web_event_actions.sql`. Record the build hashes, active policy, ACK and timestamps. Older builds without `category_actions` cannot verify this contract.

## Prepare a controlled test

Publish known test lists. Verify their health, freshness, counts and the agent's downloaded data, including explicit allows. Check DNS mode and agent capabilities. Incompatible agents must reject unsupported actions. Isolate other filters and use controlled domains. Do not browse dangerous sites to test classification.

| Test | Expected observation |
| --- | --- |
| Category Allow, global monitoring off | Normal DNS, no browsing event |
| Block | Block response and `blocked` event |
| Monitor | Upstream answer and `monitored` event |
| Global monitoring on, uncategorized domain | Permitted and monitored |
| Global monitoring on, explicit category Allow | Permitted without a browsing event |
| Explicit domain Allow in a blocked or monitored category | The exception wins without a browsing event |
| Overlapping categories | Block takes priority over Monitor, then Allow |
| Schedule active or inactive | Combine active rules and check boundaries and time zone |
| Missing list or invalid digest | Reject the new policy and keep the last valid protection |
| Offline restart | Require valid cached data, including monitoring exclusions |
| Expired token and re-enrollment | Re-advertise capabilities before fetching policy |
| Retransmitted batch | No double counting |
| Saturated queue | Count dropped events separately |

In a DNS-mode test guest after ACK, replace the reserved example with a controlled domain in the known test set.

```powershell
$testDomain = 'test.example'
Clear-DnsClientCache
Resolve-DnsName -Name $testDomain -Type A -DnsOnly -NoHostsFile -QuickTimeout
```

Use the system resolver configured by the agent. Wait for event upload. Test fresh Chrome and Firefox profiles separately, verify keyboard controls and warning labels and compare monitored and blocked counts. DNS can reflect prefetch or applications. It does not establish a user's full browsing history or media playback. The optional extension requires its own native broker and integration acceptance.

## Prior evidence

[The November 2026 run](../validation/windows-web-actions-ec50572-review-2026-11-21.json) recorded 11/11 policy scenarios, 6/6 browser checks, 5/5 recovery checks and successful MSI removals. It covered active and inactive schedules, excluding exact boundaries. Ordered rules, SafeSearch, anti-bypass, authenticated streaming and extension delivery require separate verification.
