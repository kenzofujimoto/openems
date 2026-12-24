# Endpoint management interoperability notes

[Português (Brasil)](SPEC-INTEROP.pt-BR.md) · [Documentation](../README.md)

These clean-room notes describe interface names found in a lab installation and the behavior inferred from them. The original inspection used static strings. It did not capture a network session. The [Portuguese record](SPEC-INTEROP.pt-BR.md) retains the original evidence labels, reconstruction, diagrams and open questions. The [OpenEMS server](../../app/api.py) and [native agent](../../agent-rs/) are the sources for what this project actually implements.

Keep observations separate from assumptions. Use independently written code, preserve provenance, and keep proprietary code, binaries, branding and private captures outside the repository. Review distribution rights before publishing material from a lab.

## 1. Topology

The observed endpoint channel uses TCP port 8013. TLS was inferred. A separate management API uses `/api/v1/`, and SAML service-provider routes use `/fct_saml/`. The proposed implementation placed a device service in front of a queue, cache and SQL database. These observations alone cannot establish compatibility with a specific commercial release.

## 2. Endpoint channel

### 2.1 Registration options

Observed settings included the management host or an invitation, TCP port (default 8013), site or `vdom` (default `Default`) and an optional registration key.

### 2.2 Observed route names

| Method and route | Inferred purpose |
| --- | --- |
| `POST /fct/api/public/v1/register/` | Initial registration |
| `POST /fct/api/public/v1/refresh/` | Session renewal |
| `POST /fct/api/public/v1/update_client_id/` | Client ID reassignment |

### 2.3 Identity

Observed field names include `devid`, `uid`, `fgtserial`, `emsserial`, `regip`, `fctver`, `os`, `hostname` and `pcdomain`. Treat device identifiers, serial numbers and network information as sensitive.

### 2.4 Telemetry and configuration

The original notes record `host_tags` for posture, chunked avatar uploads, a periodic heartbeat and configuration updates. Exact encodings, chunk sizes and timing remain unverified for the external implementation.

### 2.5 Inferred lifecycle

The working hypothesis is registration, possible reassignment of a client ID, periodic telemetry with profile updates and renewal at expiry. Avoid using this hypothesis as a wire format.

## 3. Management API

The inspection found names for endpoint index, count, export, cloud summary and charts, plus avatar reporting, host tags and group assignment. Other names covered compliance, certificates, events and deployments. See the [original route inventory](SPEC-INTEROP.pt-BR.md) for the full sample. Check [OpenEMS management routes](../../app/management.py) before building a client.

## 4. SAML

Observed routes under `/fct_saml/` included `login`, `{prefix}/acs`, `{prefix}/metadata` and `parse_remote_metadata`. The proposed integration uses the management service as the SAML service provider and an external identity provider. See the [OpenEMS implementation](../../app/saml.py).

## 5. Proposed data model

The reconstructed model links an endpoint to its registrations, posture tags, avatar chunks, telemetry events, policy and optional appliance serial. Refer to [OpenEMS models](../../app/models.py) and [migrations](../../app/migrations.py) for actual storage.

## 6. OpenEMS architecture

The [server](../../app/) exposes agent and operator endpoints. The [React console](../../web/src/) manages published profiles, assignments and device reports. The reference deployment uses PostgreSQL and Redis. The [native Windows agent](../../agent-rs/) enforces supported policies. OpenEMS adds its own [web actions](../web-filter-actions-contract.md), [location policies](network-locations.md) and [approved ticket automation](../automation.md).

## 7. Evidence gaps

External payload formats, heartbeat cadence, avatar chunk sizing, enrollment authentication, certificate validation and configuration semantics still require independent evidence. [Lab notes](../operations/LAB-CAPTURE.md) describe the scope of the original investigation. Keep any authorized observations private and scrub identifiers before sharing findings.
