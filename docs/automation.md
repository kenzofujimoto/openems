# Process a domain-block request with approval

[Português (Brasil)](automation.pt-BR.md) · [Documentation](README.md)

`python -m tools.openems_automation` reads one JSON object from standard input and writes one JSON object to standard output. It adds a simple block to a published group profile. The default operation only prepares a proposal. It does not read free-form ticket descriptions, run a model, contact an IT service desk or send a reply.

## Validate the request

```json
{"ticket_id":"INC-42","action":"block_domain","group":"Default","domain":"example.org"}
```

Verify the requester, group authorization and ticket in the source system. Keep attachments and comments outside the CLI and treat all model output as untrusted.

- Ticket IDs begin with an ASCII letter or digit and allow letters, digits, underscores and hyphens up to 64 characters. The exact effective group name allows the same characters plus spaces and periods, up to 128 characters.
- Domain matching normalizes case and IDNA. `example.org` also covers `www.example.org`. An input beginning with `www.` covers that specific name only.
- URLs, IPs, wildcards, extra fields, duplicate keys and requests over 8,192 characters are rejected. Review shared dependencies such as identity, updates and connectivity. The management host is protected.

Run from a trusted checkout with the development dependencies installed. Use an HTTPS origin without credentials, path or query parameters. Plain HTTP is restricted to localhost and loopback addresses. The client checks certificates, rejects redirects, ignores environment proxies and uses a ten-second timeout per HTTP operation.

Obtain short-lived bearer sessions via `POST /api/v1/auth/login`. Inject tokens through a vault into separate processes. Keep them out of arguments, logs, tickets, shell history and model context.

## 1. Prepare with a viewer account

Inject only `OPENEMS_READ_TOKEN`. Store proposals in a restricted directory.

```powershell
$env:OPENEMS_BASE_URL = 'https://ems.example'
$ticket = '{"ticket_id":"INC-42","action":"block_domain","group":"Default","domain":"example.org"}'
$result = $ticket | python -m tools.openems_automation
if ($LASTEXITCODE -ne 0) { throw $result }
$result
if (($result | ConvertFrom-Json).state -eq 'proposed') {
    $result | Set-Content -LiteralPath .\INC-42.json -Encoding ascii
}
```

`unchanged` means an explicit rule already covers the request. For `proposed`, review the normalized domain, origin, group, effective members, changed field, original version and expiry. Compare membership with the console. Preserve the original JSON and route its fingerprint through an independently authenticated approval channel.

## 2. Apply from the operator's executor

Use a separate process with `OPENEMS_WRITE_TOKEN` from an administrator session. Keep this environment inaccessible to the model. Obtain the approved fingerprint from the independent record. Never automatically copy it from the proposal.

```powershell
$env:OPENEMS_BASE_URL = 'https://ems.example'
$env:OPENEMS_APPROVED_FINGERPRINT = Read-Host 'Fingerprint approved in the ticket system'
try {
    Get-Content -Raw -LiteralPath .\INC-42.json | python -m tools.openems_automation --apply
    if ($LASTEXITCODE -ne 0) { throw 'Check status before retrying.' }
} finally {
    Remove-Item Env:OPENEMS_APPROVED_FINGERPRINT -ErrorAction SilentlyContinue
}
```

The fingerprint binds the request, server, group, membership, policy field, version, digests and issue and expiry times for ten minutes. It is public. Authorization depends on the protected executor and authenticated approval record.

The CLI checks profiles, location mappings, capabilities and membership again before sending one `POST /api/v1/profiles/{group}` with `If-Match`. After HTTP 412, prepare and review a new proposal. The digest check is atomic, but membership and capabilities can still change between the final read and write. Review returned warnings and confirm the outcome.

## 3. Check with the viewer account

Use the original proposal even after it expires.

```powershell
Get-Content -Raw -LiteralPath .\INC-42.json | python -m tools.openems_automation --status
```

| State | Meaning |
| --- | --- |
| `published` | The server accepted a new version. Check agent status next |
| `already_published` | The expected version and digest already exist. No write was sent |
| `not_published` | The original version is still active |
| `pending` | At least one registered member has yet to acknowledge the expected policy |
| `agent_error` | Review reported errors in the console |
| `acknowledged` | All checked members reported the expected version without current errors |
| `superseded` | Review the changed version or digest before acting again |

Errors return exit code 1 and an `error` field. Successful queries return 0 even for pending or error states on the device. Inspect `state` and verify the effect on the endpoint before closing the ticket. After a network failure, check status before retrying. The CLI does not retry a write automatically. Keep deduplication and approvals in the ticket system and correlate the administrator, time and version with `profile.publish`.

## Limits and next integrations

For legacy profiles the CLI appends to `web_filter.blocked` and removes an empty `domain_rules` table. For ordered rules it appends a Simple Block and requires the appropriate DNS capabilities. Conflicting exceptions, missing capabilities, empty groups, missing profiles, location mappings and `app_catalog` require manual review. Offline devices remain in scope.

An isolated model could extract the four request fields. A workflow could verify the ticket and expose only proposal and status operations to the model. Unattended publishing still requires permissions scoped by action and group, persistent ticket deduplication, approver auditing and a transactional membership check. Keep credentials, shell access and direct API access out of the model's environment.

Run `python -m pytest tests/test_automation.py -q` for the in-memory test workflow.
