import type { PolicyBody } from "./management";
import type { Endpoint } from "./schemas";

function fields(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function list(value: unknown): unknown[] { return Array.isArray(value) ? value : []; }

// Mirror app.capabilities.required_tags for the candidate body, before the API commits a revision.
export function requiredTags(body: PolicyBody): string[] {
  const tags: string[] = [];
  if (body.block_page) tags.push("block-page:v1");
  const usb = fields(body.usb_control);
  const apps = fields(body.app_control);
  if (list(usb.rules).length || (usb.default_action ?? "allow") !== "allow") tags.push("usb-control:v1");
  // The server expands catalog actions using current fleet inventory at publication time.
  const decisions = Object.values(fields(fields(body.app_catalog).actions));
  if (list(apps.execution_rules).length || decisions.includes("block")) tags.push("app-control:wdac");
  if (list(apps.network_blocked).length || decisions.includes("block_network")) tags.push("app-control:network");

  const web = fields(body.web_filter);
  const windows = list(web.scheduled).map(fields);
  const periods = [web, ...windows];
  const rules = list(web.domain_rules).map(fields);
  const actions = periods.flatMap(period => Object.values(fields(period.category_actions)));
  const categories = actions.length > 0 || periods.some(period => list(period.blocked_categories).length);
  const monitoring = web.monitor_all === true || actions.includes("monitor") || rules.some(rule => rule.action === "monitor");
  const search = Object.keys(fields(web.safe_search)).length > 0;
  const wildcard = [...list(web.allowed), ...periods.flatMap(period => list(period.blocked))]
    .some(domain => typeof domain === "string" && domain.startsWith("*."));
  if (search || windows.length) tags.push("web-filter:v2");
  if (categories) tags.push("web-filter:categories");
  if (rules.length || actions.length || web.monitor_all === true) tags.push("web-filter:actions");
  if (rules.length) tags.push("web-filter:domain-rules:v1");
  if (monitoring) tags.push("web-filter:monitor");
  if (rules.length || categories || monitoring || search || wildcard) tags.push("web-filter:dns");
  return tags;
}

export function groupMembers(endpoints: Endpoint[], vdom: string) {
  return endpoints.filter(endpoint => endpoint.status === "registered" && endpoint.effective_vdom === vdom);
}

export function incompatibleMembers(members: Endpoint[], body: PolicyBody) {
  // Older agents ignore optional appearance settings. Enforcement requirements still apply.
  const tags = requiredTags(body).filter(tag => tag !== "block-page:v1");
  return members.flatMap(({ devid, hostname, host_tags }) => {
    const missing = tags.filter(tag => !host_tags.includes(tag));
    return missing.length ? [{ devid, hostname, missing }] : [];
  });
}
