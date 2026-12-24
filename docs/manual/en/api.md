# Query the API and preview a ticket

Use the management API to check server state. The command-line tool on `main` also lets you preview a domain block request for a single group with a published profile.

## Count enrolled devices

Use a temporary read-only session obtained through the server's authentication flow (`POST /api/v1/auth/login`). This example assumes that a vault supplies `OPENEMS_BASE_URL` with the HTTPS origin, without `/panel/`, and `OPENEMS_READ_TOKEN` with a `viewer` account's Bearer token. Keep credentials out of scripts and tickets.

```powershell
$origin = $env:OPENEMS_BASE_URL
$headers = @{ Authorization = "Bearer $env:OPENEMS_READ_TOKEN" }
Invoke-RestMethod -Method Get -Uri "$origin/api/v1/endpoints/count" -Headers $headers -MaximumRedirection 0 -ErrorAction Stop
```

With one enrolled device, expect the JSON body `{"count":1}`. The number is the total enrollment count. To check policy application, compare the following responses.

| Request | What to check |
| --- | --- |
| `GET /api/v1/profiles` | Group (`vdom`), version, and `digest` of the published policy |
| `GET /api/v1/endpoints/index` | Effective group (`effective_vdom`), applied group (`applied_vdom`), version (`config_version`), `applied_digest`, and `last_error` |
| `GET /api/v1/endpoints/detail?devid=LAB-01` | Status of a single device. Replace the sample ID with the URL-encoded device identifier. |

**HTTP 401** means authentication is required or the session has expired. Sign in again. For **HTTP 403**, check the account's permissions. If publishing returns **HTTP 412**, fetch the profile again and review the change against the current version.

## Preview a simple block

From the project root, use the Python development environment with `requirements-dev.txt` installed. Before processing a ticket, confirm the requester's authorization and the effective group. This example uses a fictional group named `Piloto` with at least one enrolled device.

```powershell
$ticket = '{"ticket_id":"INC-42","action":"block_domain","group":"Piloto","domain":"example.org"}'
$result = $ticket | python -m tools.openems_automation
if ($LASTEXITCODE -ne 0) { throw $result }
$result | ConvertFrom-Json
```

The preview queries the server without publishing. With `unchanged`, the request is already covered. With `proposed`, check the domain, group, device count, base version, and proposal expiration. Verify the device list in the console. Keep the original JSON intact.

## Separate approval from execution

1. The operator reviews the proposal and `fingerprint` through an authenticated channel. Approval must be independent of the preview.
2. A separate runner receives `OPENEMS_WRITE_TOKEN` and `OPENEMS_APPROVED_FINGERPRINT` through the authorized workflow. Only this process should pass the original proposal to `--apply` through standard input.
3. With the read credential, pass the same proposal to `--status`. If a transport error occurs, check the status before retrying publication.
4. With `pending`, wait for acknowledgments. With `agent_error`, [investigate the error](diagnostico.md). With `acknowledged`, verify the [effect on Windows](dominios.md). If another version replaced the change (`superseded`), review the current profile.

The CLI accepts only simple blocks. Empty groups, incompatible profiles, and location policies require manual review. See [ticket automation with approval](https://github.com/kenzofujimoto/openems-server/blob/main/docs/automation.md) for the full procedure.
