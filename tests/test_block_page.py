"""Group-scoped, versioned block pages use the existing policy channel."""

import base64
import struct
import zlib

import pytest
from fastapi.testclient import TestClient

from agent.policy import policy_digest, validate_policy
from app.api import create_app
from app.service import EmsService

PAGE = {
    "organization": "Example",
    "title": "Acesso restrito",
    "message": "Acesso negado.\nPolítica da organização.",
    "primary_color": "#0012ab",
    "secondary_color": "#FFee00",
    "show_category": False,
}


def chunk(name: bytes, data: bytes = b"") -> bytes:
    return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))


def png(width=1, height=1, *, before=b"", image=None, end=None, depth=8, color=6, interlace=0):
    if end is None:
        end = chunk(b"IEND")
    header = struct.pack(">IIBBBBB", width, height, depth, color, 0, 0, interlace)
    if image is None:
        image = zlib.compress(bytes((1 + 4 * width) * height))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + before + chunk(b"IDAT", image) + end


def encoded(data):
    return base64.b64encode(data).decode("ascii")


@pytest.mark.parametrize("page", [
    None, True, [], {}, {**PAGE, "organization": "  "}, {**PAGE, "title": ""},
    {**PAGE, "title": "T" * 101}, {**PAGE, "organization": "a" * 101},
    {**PAGE, "message": "!" * 501}, {**PAGE, "contact": "@" * 161},
    {**PAGE, "footer": "?" * 161}, {**PAGE, "show_category": 1}, {**PAGE, "show_category": "true"},
    {**PAGE, "message": "\x00"}, {**PAGE, "title": "A\nB"}, {**PAGE, "contact": "\x7f"},
    {**PAGE, "footer": "\ud800"}, {**PAGE, "primary_color": "#fff"},
    {**PAGE, "secondary_color": "#123456;url()"}, {**PAGE, "logo_png": None},
    {**PAGE, "css": "background:url()"}, {**PAGE, "contact": False},
    *[{key: val for key, val in PAGE.items() if key != missing} for missing in PAGE],
])
def test_policy_rejects_malformed_customization(page):
    with pytest.raises(ValueError, match="block_page"):
        validate_policy({"block_page": page})


@pytest.mark.parametrize("logo", [
    "https://example.test/icon", "data:image/png;base64," + encoded(png()),
    "not base64", encoded(png()) + "\n", encoded(b"<svg/>"), "A" * 65540,
    encoded(png(width=0)), encoded(png(height=0)), encoded(png(width=1025)), encoded(png(height=513)),
    encoded(png(end=b"")), encoded(png() + b"tail"), encoded(png()[:-1] + b"\0"),
    encoded(png(image=b"corrupt")), encoded(png(image=zlib.compress(b"\0" * 100_000))),
    encoded(png(image=zlib.compress(b"\5\0\0\0\0"))), encoded(png(before=chunk(b"acTL"))),
    encoded(png(before=chunk(b"XXXX"))), encoded(png(before=chunk(b"IHDR"))),
    encoded(png(color=3, image=zlib.compress(b"\0\1"))), encoded(png(depth=3)),
    encoded(png(interlace=2)), encoded(png(color=1)), encoded(png(end=chunk(b"IEND", b"x"))),
    encoded(png(before=chunk(b"PLTE", b"x"))), encoded(png()[0:33] + chunk(b"IEND")),
    encoded(png()[0:33] + chunk(b"IDAT", zlib.compress(bytes(5))) + chunk(b"tEXt") + chunk(b"IDAT") + chunk(b"IEND")),
], ids=lambda item: item[:18])
def test_logo_requires_a_bounded_static_png(logo):
    with pytest.raises(ValueError, match="block_page"):
        validate_policy({"block_page": {**PAGE, "logo_png": logo}})


@pytest.mark.parametrize("logo", [
    "", encoded(png(1024, 512)), encoded(png(depth=16, interlace=1, image=zlib.compress(bytes(9)))),
    encoded(png(color=3, before=chunk(b"PLTE", b"\xff\0\0"), image=zlib.compress(b"\0\0"))),
])
def test_branding_boundaries_preserve_the_digest(logo):
    body = {"block_page": {**PAGE, "logo_png": logo, "organization": "á" * 100,
                          "contact": "", "footer": "f" * 160, "message": "x" * 500}}
    assert validate_policy(body) == body
    assert policy_digest(validate_policy(body)) == policy_digest(body)
    assert validate_policy({"extension": 1}) == {"extension": 1}


def test_group_publish_round_trip_removal_and_validation():
    service = EmsService(require_invitation=False)
    client = TestClient(create_app(service, lab_mode=True))
    profile = "/api/v1/profiles/Default"
    web = {"web_filter": {"blocked": ["example.org"]}}
    page = {**PAGE, "logo_png": encoded(png())}
    body = {**web, "block_page": page}
    first = client.post(profile, json=web).json()
    client.post("/api/v1/profiles/Other", json=web).raise_for_status()
    second = client.post(profile, json=body, headers={"If-Match": first["digest"]}).json()
    assert second["version"] == 2 and second["digest"] == policy_digest(body)
    assert client.post(profile, json=web, headers={"If-Match": first["digest"]}).status_code == 412
    invalid = client.post(profile, json={"block_page": {**page, "logo_png": "not-a-logo"}})
    assert invalid.status_code == 422 and "not-a-logo" not in invalid.text
    profiles = {row["vdom"]: row["body"] for row in client.get("/api/v1/profiles").json()}
    assert profiles == {"Default": body, "Other": web}
    reset = client.post(profile, json=web, headers={"If-Match": second["digest"]}).json()
    assert reset["version"] == 3 and reset["digest"] == first["digest"]


def test_branding_warns_but_does_not_prevent_enforcement_or_ack():
    service = EmsService(require_invitation=False)
    client = TestClient(create_app(service, lab_mode=True))
    device = client.post("/fct/api/public/v1/register/", json={"devid": "late-upgrade"}).json()
    cid = device["client_id"]
    tags = ["web-filter:actions", "web-filter:dns", "web-filter:monitor"]
    service.ingest_host_tags(cid, tags)
    body = {"block_page": PAGE, "web_filter": {"monitor_all": True, "blocked": []}}
    result = client.post("/api/v1/profiles/Default", json=body).json()
    assert result["warnings"] == [{"devid": "late-upgrade", "missing": ["block-page:v1"]}]
    assigned = client.get("/fct/api/public/v1/config/assigned/", params={"client_id": cid})
    assert assigned.status_code == 200 and assigned.json()["body"] == body
    ack = {"client_id": cid, "version": result["version"], "vdom": "Default", "digest": result["digest"]}
    client.post("/fct/api/public/v1/config/ack/", json=ack).raise_for_status()
    service.ingest_host_tags(cid, [*tags, "block-page:v1"])
    assert client.get("/api/v1/endpoints/index").json()[0]["missing_capabilities"] == []
