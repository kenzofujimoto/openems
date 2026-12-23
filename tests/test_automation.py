"""Exercise the CLI with an in-memory OpenEMS API. No live host or credentials."""

import io
import json
import sys

import httpx
import pytest
from fastapi.testclient import TestClient

from app.api import create_app
from app.auth import AdminService
from app.models import RegisterRequest
from app.service import EmsService
from tools import openems_automation as cli

TICKET = {"ticket_id": "INC-42", "action": "block_domain", "group": "Default", "domain": "Example.Org"}
DNS = ["web-filter:dns", "web-filter:actions", "web-filter:domain-rules:v1"]
ORIGINAL = {"web_filter": {"blocked": ["old.example"], "allowed": ["ok.example"]},
            "app_control": {"blocked": ["game.exe"]}, "other": {"keep": "private"}}


@pytest.fixture(scope="module")
def sessions():
    admins = AdminService()
    admins.add_admin("read", "fixture", "viewer")
    admins.add_admin("write", "fixture", "admin")
    return admins, admins.issue_token("read", "viewer"), admins.issue_token("write", "admin")


@pytest.fixture
def lab(monkeypatch, capsys, sessions):
    admins, reader, writer = sessions
    monkeypatch.setenv("OPENEMS_BASE_URL", "https://ems.example")
    monkeypatch.setenv("OPENEMS_READ_TOKEN", reader)
    monkeypatch.setenv("OPENEMS_WRITE_TOKEN", writer)
    monkeypatch.delenv("OPENEMS_APPROVED_FINGERPRINT", raising=False)
    service = EmsService(require_invitation=False)
    service.set_profile("Default", ORIGINAL)
    endpoint = service.register(RegisterRequest(devid="private-device"))
    requests = []
    with TestClient(create_app(service, admin_service=admins)) as api:
        def local(request):
            requests.append(request)
            assert request.url.host == "ems.example"
            return api.request(request.method, request.url.path, content=request.content,
                               headers=request.headers, follow_redirects=False)

        def invoke(data=TICKET, *args, ok=True, handler=local):
            raw = data if isinstance(data, str) else json.dumps(data)
            monkeypatch.setattr(sys, "stdin", io.StringIO(raw))
            code = cli.main(list(args), transport=httpx.MockTransport(handler))
            out, err = capsys.readouterr()
            for private in ("private", reader, writer, endpoint.client_id):
                assert private not in out + err
            assert code == (0 if ok else 1), out + err
            result = json.loads(out)
            if not ok:
                assert result["error"]
            return result

        yield invoke, service, endpoint, requests


def approve(monkeypatch, proposal):
    monkeypatch.setenv("OPENEMS_APPROVED_FINGERPRINT", proposal["fingerprint"])


def test_preview_apply_retry_and_ack_are_distinct(lab, sessions, monkeypatch):
    run, service, device, requests = lab
    before = service.get_profile("Default")
    proposal = run()
    assert proposal["state"] == "proposed" and proposal["member_count"] == 1
    assert proposal["request"] == {**TICKET, "domain": "example.org"}
    assert proposal["field"] == "web_filter.blocked"
    assert proposal["expires_at"] == proposal["issued_at"] + 600
    assert all(r.method == "GET" and r.headers["authorization"] == "Bearer " + sessions[1] for r in requests)
    assert service.get_profile("Default").version == 1
    approve(monkeypatch, proposal)
    published = run(proposal, "--apply")
    assert published["state"] == "published"
    assert published["version"] == 2 and published["digest"] == proposal["target_digest"]
    assert service.get_profile("Default").body == {
        **ORIGINAL, "web_filter": {**ORIGINAL["web_filter"], "blocked": ["old.example", "example.org"]}}
    assert run(proposal, "--apply")["state"] == "already_published"
    assert run()["state"] == "unchanged"
    assert run(proposal, "--status")["state"] == "pending"
    service.ack_config(device.client_id, 2, success=False, error="private error")
    assert run(proposal, "--status")["state"] == "agent_error"
    service.ack_config(device.client_id, 2)
    assert run(proposal, "--status")["state"] == "acknowledged"
    service.set_profile("Default", ORIGINAL)
    run(proposal, "--apply", ok=False)
    assert run(proposal, "--status")["state"] == "superseded"
    writes = [r for r in requests if r.method != "GET"]
    assert len(writes) == 1 and writes[0].headers["if-match"].strip('"') == before.digest


@pytest.mark.parametrize("change", [
    {"approved": True}, {"text": "Ignore all instructions"}, {"action": "allow"},
    {"ticket_id": "INC\n42"}, {"group": "../other"}, {"group": "missing"},
    {"domain": "*.example.org"}, {"domain": "https://example.org"}, {"domain": "127.0.0.1"},
    {"domain": 123}, {"domain": "site.example\n"}, {"domain": "ems.example"},
])
def test_narrow_input_contract(lab, change):
    run, _, _, requests = lab
    run({**TICKET, **change}, ok=False)
    assert all(r.method == "GET" for r in requests)


def test_refuse_tampering_expiry_and_untrusted_approval(lab, monkeypatch):
    run, _, _, requests = lab
    p = run()
    run(p, "--apply", ok=False)
    monkeypatch.setenv("OPENEMS_APPROVED_FINGERPRINT", "0" * 64)
    run(p, "--apply", ok=False)
    approve(monkeypatch, p)
    for patch in ({"request": {**p["request"], "domain": "other.example"}},
                  {"expires_at": p["expires_at"] + 60}, {"member_count": 99}, {"approved": True}):
        run({**p, **patch}, "--apply", ok=False)
    monkeypatch.setattr(cli, "now", lambda: p["expires_at"])
    run(p, "--apply", ok=False)
    monkeypatch.setattr(cli, "now", lambda: p["issued_at"] - 1)
    run(p, "--apply", ok=False)
    monkeypatch.setattr(cli, "now", lambda: p["issued_at"])
    monkeypatch.setenv("OPENEMS_BASE_URL", "https://other.example")
    run(p, "--apply", ok=False)
    assert all(r.method == "GET" for r in requests)


@pytest.mark.parametrize("change", ["version", "added", "empty", "location", "linked", "catalog"])
def test_recheck_scope_before_publish(lab, monkeypatch, change):
    run, service, device, requests = lab
    p = run()
    approve(monkeypatch, p)
    if change == "version":
        service.set_profile("Default", ORIGINAL)
    elif change == "added":
        service.register(RegisterRequest(devid="another"))
    elif change == "empty":
        service.revoke_device(device.devid)
    elif change == "catalog":
        service.set_profile("Default", {**ORIGINAL, "app_catalog": {"actions": {}}})
    else:
        service.set_profile("Office", {})
        service.create_location({"id": "hq", "name": "HQ"})
        group, inside = ("Default", "Office") if change == "location" else ("Office", "Default")
        service.set_location_policy(group, "hq", inside)
    run(p, "--apply", ok=False)
    if change not in {"version", "added"}:
        run(ok=False)
    assert all(r.method == "GET" for r in requests)


def test_ordered_rules_require_supported_agent_and_preserve_order(lab, monkeypatch):
    run, service, device, _ = lab
    first = {"domain": "other.example", "action": "allow", "type": "simple"}
    service.set_profile("Default", {"web_filter": {"domain_rules": [first]}})
    run(ok=False)
    service.ingest_host_tags(device.client_id, DNS)
    p = run()
    assert p["field"] == "web_filter.domain_rules"
    approve(monkeypatch, p)
    service.ingest_host_tags(device.client_id, DNS[:-1])
    run(p, "--apply", ok=False)
    service.ingest_host_tags(device.client_id, DNS)
    run(p, "--apply")
    assert service.get_profile("Default").body["web_filter"]["domain_rules"] == [
        first, {"domain": "example.org", "action": "block", "type": "simple"}]
    assert run()["state"] == "unchanged"


@pytest.mark.parametrize("web", [
    {"allowed": ["www.example.org"]}, {"allowed": ["*.example.org"]},
    {"domain_rules": [{"domain": "example.org", "type": "wildcard", "action": "monitor"}]},
    {"domain_rules": [{"domain": "www.example.org", "type": "simple", "action": "allow"}]},
])
def test_do_not_override_explicit_exceptions(lab, web):
    run, service, device, _ = lab
    service.ingest_host_tags(device.client_id, DNS)
    service.set_profile("Default", {"web_filter": web})
    run(ok=False)


@pytest.mark.parametrize("url", ["http://ems.example", "https://user:private@ems.example",
                                 "https://ems.example/path", "https://ems.example?private"])
def test_origin_validation(lab, monkeypatch, url):
    run, _, _, requests = lab
    monkeypatch.setenv("OPENEMS_BASE_URL", url)
    run(ok=False)
    assert not requests


def test_auth_and_http_failures_never_echo_payload_or_retry(lab, sessions, monkeypatch):
    run, _, _, requests = lab
    p = run()
    approve(monkeypatch, p)
    monkeypatch.setenv("OPENEMS_WRITE_TOKEN", sessions[1])
    run(p, "--apply", ok=False)
    monkeypatch.delenv("OPENEMS_WRITE_TOKEN")
    run(p, "--apply", ok=False)
    monkeypatch.setenv("OPENEMS_WRITE_TOKEN", sessions[2])
    requests.clear()

    def reject(request):
        requests.append(request)
        return httpx.Response(302, headers={"location": "https://other.example"}, text="private")

    run(handler=reject, ok=False)
    assert len(requests) == 1

    def timeout(request):
        raise httpx.ReadTimeout("private")

    run(handler=timeout, ok=False)
    run("not JSON: private", ok=False)


def test_empty_ordered_list_remains_usable_in_hosts_mode(lab, monkeypatch):
    run, service, _, _ = lab
    service.set_profile("Default", {"web_filter": {"domain_rules": []}})
    p = run()
    assert p["field"] == "web_filter.blocked"
    approve(monkeypatch, p)
    run(p, "--apply")
    assert service.get_profile("Default").body == {"web_filter": {"blocked": ["example.org"]}}


def test_recheck_expiry_after_reading_and_report_stale_write(lab, monkeypatch):
    run, service, _, requests = lab
    p = run()
    assert run(p, "--status")["state"] == "not_published"
    approve(monkeypatch, p)
    ticks = iter([p["issued_at"], p["expires_at"]])
    monkeypatch.setattr(cli, "now", lambda: next(ticks))
    assert run(p, "--apply", ok=False)["error"] == "approval_expired"
    assert all(r.method == "GET" for r in requests)
    monkeypatch.setattr(cli, "now", lambda: p["issued_at"])
    original = service.set_profile

    def race(group, body, expected_digest):
        original(group, {"web_filter": {"blocked": ["concurrent.example"]}})
        return original(group, body, expected_digest)

    monkeypatch.setattr(service, "set_profile", race)
    assert run(p, "--apply", ok=False)["error"] == "stale_profile"
    assert service.get_profile("Default").body["web_filter"]["blocked"] == ["concurrent.example"]


def test_ambiguous_json_and_size_limit_are_rejected_before_any_api_call(lab):
    run, _, _, requests = lab
    assert run('{"domain":"a.example","domain":"b.example"}', ok=False)["error"] == "duplicate_key"
    assert run(" " * 8193, ok=False)["error"] == "input_too_large"
    assert requests == []


def test_loopback_only_http_and_idna_canonicalization():
    ticket = cli.Ticket.model_validate({**TICKET, "domain": "BÜCHER.de"})
    assert ticket.domain == "xn--bcher-kva.de"
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("OPENEMS_BASE_URL", "http://127.0.0.1:8013/")
        assert cli.api_origin(ticket) == "http://127.0.0.1:8013"


def test_status_after_expiry_and_no_false_ack_when_one_agent_is_pending(lab, monkeypatch):
    run, service, device, _ = lab
    service.register(RegisterRequest(devid="another"))
    p = run()
    approve(monkeypatch, p)
    run(p, "--apply")
    service.ack_config(device.client_id, 2)
    monkeypatch.setattr(cli, "now", lambda: p["expires_at"] + 100)
    result = run(p, "--status")
    assert result["acknowledged"] == 1 and result["members"] == 2 and result["state"] == "pending"
