"""Agent capabilities a policy needs, matched against the host tags agents report.

Old agents ignore what they do not understand; the panel warns instead of refusing to publish,
so a fleet can be upgraded gradually.
"""

from __future__ import annotations

import re
from typing import Any

BLOCK_PAGE_TAG = "block-page:v1"


def required_tags(body: Any) -> list[str]:
    tags = []
    if isinstance(body, dict):
        if "block_page" in body:
            tags.append(BLOCK_PAGE_TAG)
        usb = body.get("usb_control")
        apps = body.get("app_control")
        if isinstance(usb, dict) and (usb.get("rules") or usb.get("default_action", "allow") != "allow"):
            tags.append("usb-control:v1")
        if isinstance(apps, dict):
            if apps.get("execution_rules"):
                tags.append("app-control:wdac")
            if apps.get("network_blocked"):
                tags.append("app-control:network")
    web_filter = body.get("web_filter") if isinstance(body, dict) else None
    if not isinstance(web_filter, dict):
        return tags
    windows = [window for window in web_filter.get("scheduled") or [] if isinstance(window, dict)]
    rules = [*(web_filter.get("blocked") or []), *(web_filter.get("allowed") or []),
             *(rule for window in windows for rule in window.get("blocked") or [])]
    categories = bool(web_filter.get("blocked_categories")) or any(window.get("blocked_categories") for window in windows)
    action_maps = [web_filter.get("category_actions"), *(window.get("category_actions") for window in windows)]
    actions = [action for mapping in action_maps if isinstance(mapping, dict) for action in mapping.values()]
    domain_rules = web_filter.get("domain_rules") or []
    ordered_domains = bool(domain_rules)
    uses_actions = ordered_domains or any(isinstance(mapping, dict) and mapping for mapping in action_maps) or web_filter.get("monitor_all") is True
    monitoring = ("monitor" in actions or web_filter.get("monitor_all") is True
                  or any(rule.get("action") == "monitor" for rule in domain_rules if isinstance(rule, dict)))
    # Allow categories also need membership data to suppress global observation.
    categories = categories or bool(actions)
    safe_search = bool(web_filter.get("safe_search"))
    if safe_search or windows:
        tags.append("web-filter:v2")
    if categories:
        tags.append("web-filter:categories")
    if uses_actions:
        tags.append("web-filter:actions")
    if ordered_domains:
        tags.append("web-filter:domain-rules:v1")
    if monitoring:
        tags.append("web-filter:monitor")
    # Wildcards, SafeSearch and categories are enforced by the local resolver; hosts mode cannot.
    if ordered_domains or categories or monitoring or safe_search or any(isinstance(rule, str) and rule.startswith("*.") for rule in rules):
        tags.append("web-filter:dns")
    return tags


def _linux_supports(tag: str, body: dict, tags: list[str]) -> bool:
    """Allow only the subset the Linux backend can apply to this policy."""
    if "os:linux" not in tags:
        return False
    if tag == "usb-control:v1" and "usb-control:usbguard-allow-block" in tags:
        usb = body["usb_control"]
        return usb.get("default_action", "allow") in ("allow", "block") and all(
            rule.get("action") in ("allow", "block") and rule.get("class", "storage") == "storage"
            and "instance_id" not in rule
            and ("serial" not in rule or re.fullmatch(r"[A-Za-z0-9._/-]{1,512}", rule["serial"]))
            for rule in usb.get("rules", [])
        )
    if tag == "app-control:wdac" and "app-control:fapolicyd-path-hash" in tags:
        return all(_linux_execution_rule(rule, tags) for rule in body["app_control"]["execution_rules"])
    return False


def _linux_execution_rule(rule: dict, tags: list[str]) -> bool:
    value = rule.get("value", "")
    if rule.get("if_present"):
        return False
    if rule.get("kind") == "hash":
        return "app-control:fapolicyd-sha256" in tags and bool(re.fullmatch(r"[a-fA-F0-9]{64}", value))
    return (rule.get("kind") == "path" and bool(re.fullmatch(r"/[A-Za-z0-9._/-]{0,511}", value))
            and not any(part in (".", "..") for part in value.split("/")))


def missing_tags(body: Any, host_tags: list[str], *, include_optional: bool = True) -> list[str]:
    # Branding is advisory. Older agents must still receive and enforce web actions.
    return [tag for tag in required_tags(body)
            if tag not in host_tags and (include_optional or tag != BLOCK_PAGE_TAG)
            and not _linux_supports(tag, body, host_tags)]
