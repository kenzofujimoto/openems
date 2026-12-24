# Category coverage and domain exceptions

[Português (Brasil)](web-filter-compatibility.pt-BR.md) · [Documentation](README.md)

The console displays the categories that the server published. Review list health, dates and counts before assigning a policy. The agent validates digests and caches lists. Missing, empty, stale or invalid lists may leave gaps. In particular, broad monitoring requires the allow categories to be available so the agent can respect exclusions.

## Policy behavior

`web_filter.category_actions` selects Allow, Block or Monitor. Legacy `blocked_categories` remains available. Overlapping categories use Block, then Monitor, then Allow. Explicit domain exceptions take precedence. Follow [ordered domain rules](ordered-domain-rules.md) when using the newer table. With legacy lists, `web_filter.allowed` overrides domain, category and schedule blocks.

An exception applies to DNS names. It cannot reclassify a URL, override an independent application policy or authorize a timed user override. For example, block the streaming category and add a Wildcard Allow for `netflix.com`. Verify the group, publish and wait for ACK. Check login and playback separately. Allow only observed dependencies after checking the impact on other services sharing a CDN.

## How to read the category map

These comparisons are the project's interpretation of the [FortiOS category names](https://docs.fortinet.com/document/fortigate/8.0.0/fortios-log-message-reference/755423/fortiguard-web-filter-categories) and [FortiGuard descriptions](https://www.fortiguard.com/webfilter/categories) reviewed on 27 October 2026. Even close labels use distinct classifications. The table does not establish equal coverage, policy import or enforcement parity.

| OpenEMS category | Related FortiGuard labels | Relationship |
| --- | --- | --- |
| Adult content (`adult`) | Pornography, Nudity and Risque, Lingerie and Swimsuit | Grouped |
| Dating (`dating`) | Dating | Close |
| Gambling (`gambling`) | Gambling | Close |
| Malware (`malware`) | Malicious Websites, part of Crypto Mining | Partial |
| Phishing (`phishing`) | Phishing | Close |
| Hacking (`hacking`) | Hacking | Close |
| VPN and proxies (`proxy`) | Proxy Avoidance | Partial |
| Drugs (`drugs`) | Drug Abuse, part of Marijuana | Partial |
| Violence and hate (`violence`) | Explicit Violence, Discrimination | Grouped |
| Dangerous materials (`weapons`) | Weapons (Sales) | Partial |
| Piracy (`warez`) | Part of Illegal or Unethical | Partial |
| Games (`games`) | Games | Close |
| Audio and video (`streaming`) | Streaming Media and Download, Internet Radio and TV | Grouped |
| File hosting and downloads (`filehosting`) | File Sharing and Storage, Freeware and Software Downloads | Grouped |
| Social networks (`social`) | Social Networking | Close |
| Chat and messaging (`chat`) | Web Chat, Instant Messaging | Grouped |
| Webmail (`webmail`) | Web-based Email | Close |
| Shopping (`shopping`) | Shopping | Close |
| Sports (`sports`) | Sports | Close |
| News (`press`) | News and Media | Close |
| Advertising (`ads`) | Advertising | Close |
| Artificial intelligence (`ai`) | Artificial Intelligence Technology | Partial |
| Banking (`bank`) | Part of Finance and Banking | Partial |
| Financial services (`financial`) | Part of Finance and Banking, part of Brokerage and Trading | Partial |
| Jobs (`jobsearch`) | Job Search | Close |
| Web hosting (`webhosting`) | Web Hosting | Close |
| Celebrities (`celebrity`) | Part of Entertainment | Partial |

The [UT1 catalog](https://dsi.ut-capitole.fr/blacklists/index_en.php) and [source audit](category-source-audit.md) describe upstream lists. An identifier in code does not guarantee publication. The mapping lacks broad business, entertainment, government, education, IT and newly registered domain categories. In particular, celebrity sites cover only part of entertainment. Check local coverage for financial services, AI and hosting.

## Event interpretation

Monitor records observed DNS names. Allow suppresses browsing events for that decision. Blocked, monitored and dropped counts are separate. Administrator actions still appear in the audit trail. A DNS observation can come from an application or prefetch. Caches and open connections can suppress a fresh lookup. DNS cannot establish an individual user's identity, page title, URL path or query parameters.

Hosts mode lacks DNS observation. The [optional browser extension](../browser-extension/README.md) requires its own integration and acceptance. Verify the target build with the [web action matrix](web-filter-actions-acceptance.md).
