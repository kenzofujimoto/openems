"""Review one ITSM web-filter request at a time. See docs/automation.md."""

import argparse
import json
import os
import re
import sys
import time
from copy import deepcopy
from dataclasses import dataclass
from typing import Annotated, Any, Literal, Self

import httpx
from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, field_validator

from agent.policy import domain_blocked, hosts_names, normalize_domain, policy_digest, validate_policy
from app.capabilities import missing_tags

TTL = 600
Digest = Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]
Body = dict[str, Any]


class Refusal(Exception):
    """Only constant, non-sensitive messages may be returned to the caller."""


class Ticket(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, frozen=True)
    ticket_id: str = Field(pattern=r"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$")
    action: Literal["block_domain"]
    group: str = Field(pattern=r"^[a-zA-Z0-9][a-zA-Z0-9_. -]{0,127}$")
    domain: str = Field(max_length=253)

    @field_validator("domain")
    @classmethod
    def canonical_domain(cls, value: str) -> str:
        return normalize_domain(value)


class Proposal(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, frozen=True)
    state: Literal["proposed"]
    request: Ticket
    origin: str
    field: Literal["web_filter.blocked", "web_filter.domain_rules"]
    member_count: int = Field(gt=0)
    member_digest: Digest
    base_version: int = Field(gt=0)
    base_digest: Digest
    target_digest: Digest
    issued_at: int
    expires_at: int
    fingerprint: Digest

    def verify(self, origin: str, apply: bool) -> None:
        expected = policy_digest(self.model_dump(exclude={"fingerprint"}))
        if (self.origin != origin or expected != self.fingerprint
                or self.expires_at != self.issued_at + TTL or self.target_digest == self.base_digest):
            raise Refusal("invalid_proposal")
        if apply:
            if os.environ.get("OPENEMS_APPROVED_FINGERPRINT") != expected:
                raise Refusal("approval_required")
            if not self.issued_at <= now() < self.expires_at:
                raise Refusal("approval_expired")


class Profile(BaseModel):
    model_config = ConfigDict(strict=True)
    vdom: str
    version: int
    digest: Digest
    body: Body


class Device(BaseModel):
    model_config = ConfigDict(strict=True)
    devid: str
    client_id: str
    effective_vdom: str
    status: Literal["registered", "unregistered", "quarantined"]
    host_tags: list[str]
    config_version: int
    applied_vdom: str
    applied_digest: str
    last_error: str


def now() -> int:
    return int(time.time())


def api_origin(ticket: Ticket) -> str:
    raw = os.environ.get("OPENEMS_BASE_URL", "")
    if not re.fullmatch(r"https?://[a-zA-Z0-9.\[\]:-]+/?", raw):
        raise Refusal("invalid_origin")
    url = httpx.URL(raw)
    if not url.host or (url.scheme != "https" and url.host not in {"localhost", "127.0.0.1", "::1"}):
        raise Refusal("https_required")
    if domain_blocked(url.raw_host.decode().rstrip("."), [ticket.domain], []):
        raise Refusal("management_host")
    return str(url).rstrip("/")


def explicit_action(web: Body, name: str) -> str | None:
    for rule in web.get("domain_rules", []):
        pattern = ("*." if rule["type"] == "wildcard" else "") + rule["domain"]
        if domain_blocked(name, [pattern], []):
            return rule["action"]
    for key, action in (("allowed", "allow"), ("blocked", "block")):
        if domain_blocked(name, web.get(key, []), []):
            return action
    return None


def candidate(body: Body, domain: str) -> Body:
    """Append only. Existing exceptions and other profile sections are never rewritten."""
    if "app_catalog" in body:
        raise Refusal("dynamic_catalog")
    updated = deepcopy(body)
    web = updated.setdefault("web_filter", {})
    actions = {explicit_action(web, name) for name in hosts_names([domain], [])}
    if actions & {"monitor", "allow"}:
        raise Refusal("existing_exception")
    if actions == {"block"}:
        return body
    if web.get("domain_rules"):
        web["domain_rules"].append({"type": "simple", "domain": domain, "action": "block"})
    else:
        # An empty ordered table cannot be mixed with nonempty hosts lists.
        web.pop("domain_rules", None)
        web.setdefault("blocked", []).append(domain)
    validated = validate_policy(updated)
    if policy_digest(validated) != policy_digest(updated):
        raise Refusal("profile_requires_migration")
    return validated


def response_data(response: httpx.Response) -> Any:
    if response.status_code == 412:
        raise Refusal("stale_profile")
    if response.status_code != 200:
        raise Refusal(f"openems_http_{response.status_code}")
    return response.json()


@dataclass
class Snapshot:
    profile: Profile
    members: list[Device]
    target: Body

    @property
    def membership(self) -> str:
        return policy_digest({"members": sorted((m.devid, m.client_id) for m in self.members)})

    @classmethod
    def read(cls, api: httpx.Client, ticket: Ticket) -> Self:
        profiles = TypeAdapter(list[Profile]).validate_python(response_data(api.get("/api/v1/profiles")))
        matches = [p for p in profiles if p.vdom == ticket.group]
        if len(matches) != 1:
            raise Refusal("unknown_group")
        profile = matches[0]
        if profile.digest != policy_digest(profile.body):
            raise Refusal("invalid_profile_digest")
        target = candidate(profile.body, ticket.domain)
        locations = response_data(api.get("/api/v1/location_policies"))
        if not isinstance(locations, list) or any(ticket.group in (m["vdom"], m["inside_vdom"]) for m in locations):
            raise Refusal("location_policy")
        devices = TypeAdapter(list[Device]).validate_python(response_data(api.get("/api/v1/endpoints/index")))
        members = [d for d in devices if d.status == "registered" and d.effective_vdom == ticket.group]
        if not members:
            raise Refusal("empty_group")
        if any(missing_tags(target, d.host_tags) for d in members):
            raise Refusal("unsupported_profile")
        return cls(profile, members, target)

    def preview(self, ticket: Ticket, origin: str, issued: int) -> Body:
        if self.profile.digest == policy_digest(self.target):
            return {"state": "unchanged", "ticket_id": ticket.ticket_id, "version": self.profile.version}
        fields = {
            "state": "proposed", "request": ticket.model_dump(), "origin": origin,
            "field": "web_filter.domain_rules" if "domain_rules" in self.target["web_filter"] else "web_filter.blocked",
            "member_count": len(self.members), "member_digest": self.membership,
            "base_version": self.profile.version, "base_digest": self.profile.digest,
            "target_digest": policy_digest(self.target), "issued_at": issued, "expires_at": issued + TTL,
        }
        return Proposal(**fields, fingerprint=policy_digest(fields)).model_dump()

    def status(self, proposal: Proposal) -> Body:
        profile = self.profile
        result = {"ticket_id": proposal.request.ticket_id, "version": profile.version, "digest": profile.digest}
        if self.membership != proposal.member_digest or len(self.members) != proposal.member_count:
            raise Refusal("membership_changed")
        if profile.version == proposal.base_version and profile.digest == proposal.base_digest:
            return {**result, "state": "not_published"}
        if (profile.version != proposal.base_version + 1 or profile.digest != proposal.target_digest
                or policy_digest(self.target) != profile.digest):
            return {**result, "state": "superseded"}
        errors = sum(bool(m.last_error) for m in self.members)
        acknowledged = sum(not m.last_error and m.applied_vdom == profile.vdom
                           and m.config_version == profile.version and m.applied_digest == profile.digest
                           for m in self.members)
        state = "agent_error" if errors else "acknowledged" if acknowledged == len(self.members) else "pending"
        return {**result, "state": state, "acknowledged": acknowledged, "errors": errors, "members": len(self.members)}


def publish(api: httpx.Client, origin: str, snapshot: Snapshot, proposal: Proposal) -> Body:
    proposal.verify(origin, apply=True)
    current = snapshot.status(proposal)
    if current["state"] == "superseded":
        raise Refusal("stale_profile")
    if current["state"] != "not_published":
        return {**current, "state": "already_published"}
    if snapshot.preview(proposal.request, origin, proposal.issued_at) != proposal.model_dump():
        raise Refusal("proposal_changed")
    proposal.verify(origin, apply=True)
    group = proposal.request.group
    response = api.post(f"/api/v1/profiles/{group}", json=snapshot.target, headers={"If-Match": proposal.base_digest})
    saved = response_data(response)
    if (saved["vdom"] != group or saved["version"] != proposal.base_version + 1
            or saved["digest"] != proposal.target_digest):
        raise Refusal("unexpected_publication_check_status")
    return {"state": "published", "ticket_id": proposal.request.ticket_id, "version": saved["version"],
            "digest": saved["digest"], "warnings": len(saved["warnings"])}


def unique_object(items: list[tuple[str, Any]]) -> Body:
    result = dict(items)
    if len(result) != len(items):
        raise Refusal("duplicate_key")
    return result


def execute(raw: str, *, apply: bool, status: bool, transport: httpx.BaseTransport | None) -> Body:
    if len(raw) > 8192:
        raise Refusal("input_too_large")
    data = json.loads(raw.lstrip("\ufeff"), object_pairs_hook=unique_object)
    proposal = Proposal.model_validate(data) if apply or status else None
    ticket = proposal.request if proposal else Ticket.model_validate(data)
    origin = api_origin(ticket)
    if proposal:
        proposal.verify(origin, apply)
    token = os.environ.get("OPENEMS_WRITE_TOKEN" if apply else "OPENEMS_READ_TOKEN", "")
    if not token or not token.isascii() or not token.isprintable() or " " in token:
        raise Refusal("missing_token")
    with httpx.Client(base_url=origin, headers={"Authorization": "Bearer " + token}, timeout=10,
                      trust_env=False, follow_redirects=False, transport=transport) as api:
        snapshot = Snapshot.read(api, ticket)
        if proposal is None:
            return snapshot.preview(ticket, origin, now())
        if status:
            return snapshot.status(proposal)
        return publish(api, origin, snapshot, proposal)


def main(argv: list[str] | None = None, *, transport: httpx.BaseTransport | None = None) -> int:
    parser = argparse.ArgumentParser(description="Preview an OpenEMS domain block from JSON on stdin.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--apply", action="store_true", help="Publish an operator-approved proposal.")
    mode.add_argument("--status", action="store_true", help="Read current ACK counts for a proposal.")
    args = parser.parse_args(argv)
    try:
        result = execute(sys.stdin.read(8193), apply=args.apply, status=args.status, transport=transport)
    except Refusal as exc:
        result = {"error": str(exc)}
    except (httpx.HTTPError, httpx.InvalidURL):
        result = {"error": "transport_error_check_status"}
    except (TypeError, ValueError, KeyError, AttributeError, RecursionError):
        result = {"error": "invalid_input_or_api_response"}
    print(json.dumps(result, allow_nan=False))
    return 1 if "error" in result else 0


if __name__ == "__main__":
    raise SystemExit(main())
