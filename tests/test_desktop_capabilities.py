"""Compare the server and pre-publication preview against the same host capabilities."""

import json
from pathlib import Path

import pytest

from agent.policy import validate_policy
from app.capabilities import missing_tags

CASES = json.loads((Path(__file__).parents[1] / "web/src/test/desktop-capabilities.json").read_text())


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
def test_desktop_capabilities(case):
    body = validate_policy(case["body"])
    assert missing_tags(body, case["tags"]) == case["missing"]
