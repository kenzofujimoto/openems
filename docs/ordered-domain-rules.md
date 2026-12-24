# Ordered domain rules and CSV

[Português (Brasil)](ordered-domain-rules.pt-BR.md) · [Documentation](README.md)

The first matching row wins. A domain exception takes precedence over category and schedule rules. When no row matches, normal policy evaluation continues.

- **Simple** matches the supplied domain and its `www` form.
- **Wildcard** matches the base domain and every subdomain. Enter `example.org` and choose Wildcard. Keep the asterisk out of the domain field.
- **Allow** permits the lookup without recording a browsing event. **Block** denies it and records the attempt. **Monitor** permits the lookup and records the DNS observation.

For example, place a Simple Allow for `store.example.org` above a Wildcard Block for `example.org`. Moving the broader block first would also block the store. Review the group before publishing and wait for the agent acknowledgement.

## Import and export

```csv
domain,type,action
example.org,wildcard,allow
example.net,simple,monitor
example.com,simple,block
```

Export preserves draft order. Import previews additions before changing the draft. Publication requires confirmation. The importer accepts UTF-8 with optional BOM, commas or semicolons, quoted fields, CRLF and the aliases `normal` for Simple and `log` for Monitor. URLs, paths, IP addresses, regular expressions, wildcard text and spreadsheet formulas are rejected.

Duplicate domain/type pairs invalidate the import even when actions differ. Overlapping patterns of different types remain valid. Limits are 2 MB and 10,000 rows. Each page shows up to 50 rows. Moves and row numbers refer to the whole policy even while searching.

## Delivery

Each `web_filter.domain_rules` entry contains exactly `domain`, `type` and `action`. The server normalizes IDNA, checks the schema and rejects ambiguous mixtures with populated legacy lists. Order affects the policy digest. When migrating legacy lists the editor places allows before blocks to preserve precedence. Review the preview before publishing.

Ordered rules require `web-filter:domain-rules:v1`, DNS mode and the relevant action capabilities. Check the actual endpoint capabilities. The [original implementation report](ordered-domain-rules.pt-BR.md) records the earlier build limits and test results. The [illustrated guide](manual/en/dominios.md) shows the publication workflow.
