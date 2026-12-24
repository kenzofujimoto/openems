# Block a domain and verify the result

Block a domain for the `Piloto` group, find the attempt under **Events**, and restore access. Use an [agent in DNS mode](windows.md) and a lab domain that resolves normally. Replace `example.net` with a domain you control.

## 1. Check initial access

On the test device, record the DNS response and open the site in a new window. If access already fails, choose another domain or resolve the issue before testing the policy.

```powershell
$testDomain = 'example.net'
Clear-DnsClientCache
Resolve-DnsName -Name $testDomain -Type A -DnsOnly -NoHostsFile -QuickTimeout
```

## 2. Draft the rule

1. In **Policies → Web filter**, select `Piloto` and open **Domains**. Check that the test device belongs to this group. Record the current version.
2. Select **Block website**, enter `example.net`, and select **Add to draft**. Enter only the domain. Omit `https://`, the port, and the path.

<figure markdown="span">
![Web filter showing the group selector and domain rules table](../images/en/web.png)
<figcaption>Web filter · The simulator shows Default. Select your test group and check the rule order before editing.</figcaption>
</figure>

<figure markdown="span">
![Block website dialog showing the Domain field and Add to draft button](../images/en/block.png)
<figcaption>Block website · Simulated example. The shortcut creates a Simple rule. The rule takes effect only after publication and agent synchronization.</figcaption>
</figure>

**Simple** covers `example.net` and `www.example.net`. To include `a.example.net` and `a.b.example.net` as well, choose **Advanced rule → Wildcard** and enter the base domain without `*.`.

## 3. Publish to the group

Select **Publish policy**. Check the affected devices, offline count, and change summary. If you see an unexpected change, cancel and review the draft. If the scope is correct, select **Confirm publication**.

<figure markdown="span">
![Policy review showing the group, changes, and confirmation button](../images/en/review.png)
<figcaption>Review · Sample data. Confirmation sends the policy to the server. Each agent sends an ACK after applying it.</figcaption>
</figure>

Record the new version and wait for the test device to acknowledge it. If the acknowledgment remains pending, [check synchronization](diagnostico.md).

## 4. Test and roll back

1. Repeat the DNS query from step 1. Expect a blocking response. Start a fresh browser connection. If you configured and trusted the HTTPS block page, check the local page.
2. In **Events**, select the device, choose **Website blocked**, and search for the domain. Verify the timestamp and allow time for the agent to send its event batch.
3. To restore access, select **Remove → Remove from draft** on the new row. Publish again, verify the ACK, and repeat the query. Access should match the baseline. If the change is still a draft, select **Discard changes** instead.

## Place an exception above a block

The first matching row wins. In a test profile, use **Advanced rule** and **Save domain** to add these rules in order.

| Order | Domain | Type | Action |
| --- | --- | --- | --- |
| 1 | `a.example.net` | Simple | Monitor |
| 2 | `example.net` | Wildcard | Block |

The query for `a.example.net` succeeds and generates an event. The query for `b.example.net` is blocked. Use the arrows to reverse the order and publish again. The broader rule now blocks both names. Remove both rules and publish to restore the profile.

This exercise adapts the [scope and precedence tests](https://github.com/kenzofujimoto/openems-server/blob/main/tests/test_ordered_domains.py). For time-based rules, see [categories and schedules](categorias.md).
