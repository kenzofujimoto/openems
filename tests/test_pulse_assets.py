"""The console and manual distribute the same transparent Relay artwork and local fonts."""
from pathlib import Path

from defusedxml import ElementTree

ROOT = Path(__file__).resolve().parents[1]


def test_relay_assets():
    web = ROOT / "web/public/brand"
    docs = ROOT / "docs/manual/brand"
    for file in ("pulse.svg", "public-sans.woff2", "familjen-grotesk.woff2"):
        content = (web / file).read_bytes()
        assert content == (docs / file).read_bytes()
        if file.endswith(".woff2"):
            assert content.startswith(b"wOF2")
    svg = ElementTree.parse(web / "pulse.svg").getroot()
    assert svg.attrib == {"viewBox": "0 0 64 64"}
    assert [node.tag.split("}")[-1] for node in svg] == ["path", "path", "circle"]
    assert {node.get("fill") for node in svg} == {"#164dec", "#fe5840"}
    assert svg[-1].get("r") == "7"
