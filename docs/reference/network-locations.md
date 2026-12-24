# Location-based policy selection

[Português (Brasil)](network-locations.pt-BR.md) · [Documentation](../README.md)

A machine can switch profiles when it enters or leaves a company network. The agent evaluates the signals each cycle, even when it cannot contact the server. Keep the outside policy restrictive because it is the fallback for missing, conflicting or unknown signals.

## Configure and verify

1. Publish the outside group profile and an inside profile. An inside profile without website blocks lets office users browse without the outside web restrictions.
2. Define a network location. A public egress IP in a configured public range is sufficient. Otherwise at least **two different local signal types** must match. A private address range alone could also match a home network.
3. Map the outside group to the location and inside profile. Review overlapping locations in name priority order.
4. Confirm the machine reports the expected location, version and digest. Change one signal in the lab, keep the same address range and verify the outside profile returns within a cycle when the remaining signals are insufficient.

## Signals and reporting

The agent compares local CIDRs, default gateway MAC addresses, adapter DNS suffixes and an optional internal TLS probe with a certificate SHA-256 and a two-second limit. The server returns the observed source IP in `config/assigned` as `client_ip`. This public IP signal expires after three synchronization intervals. A full-tunnel VPN may change the public IP. Ensure the ingress proxy supplies a trustworthy client address and restrict direct access to the application.

Administrators manage locations through `/api/v1/network_locations` and mappings through `/api/v1/location_policies`. Each mapping has `vdom`, `location_id` and `inside_vdom`. The assigned configuration carries `locations` with the relevant profile bodies, versions and digests. The ACK records the profile actually applied and the current location ID or an empty value. The session component notifies users of changes.

Local administrators can alter some signals. Prefer a verified public range or a pinned internal service combined with another signal. The [guest test](../../deploy/test-locations-sandbox.ps1) checks transitions and offline operation. See the [original design](network-locations.pt-BR.md) for the API fields, rejected alternatives and acceptance criteria.
