import cases from "../test/desktop-capabilities.json";
import { endpoints } from "@/mocks/data";
import type { Endpoint } from "./schemas";
import { requiredTags, incompatibleMembers, groupMembers } from "./policyCompatibility";

const host: Endpoint = { ...endpoints[0] as Endpoint, location: "", location_name: "", host_tags: [], missing_capabilities: ["obsolete"] };
const dns = "web-filter:dns";
const actions = "web-filter:actions";
const v2 = "web-filter:v2";
const categories = "web-filter:categories";
const monitor = "web-filter:monitor";
const ordered = "web-filter:domain-rules:v1";

describe("draft requirements match app.capabilities", () => {
  it.each([
    [{ blocked: ["example.org"], allowed: ["ok.example.org"] }, []],
    [{ safe_search: {}, category_actions: {}, scheduled: [], domain_rules: [] }, []],
    [{ allowed: ["*.example.org"] }, [dns]],
    [{ scheduled: [{ blocked: ["*.example.org"] }] }, [v2, dns]],
    [{ scheduled: [{ blocked: ["example.org"] }] }, [v2]],
    [{ scheduled: [{ blocked_categories: ["games"] }] }, [v2, categories, dns]],
    [{ safe_search: { engines: ["google"] } }, [v2, dns]],
    [{ category_actions: { games: "allow" } }, [categories, actions, dns]],
    [{ scheduled: [{ category_actions: { games: "monitor" } }] }, [v2, categories, actions, monitor, dns]],
    [{ monitor_all: true }, [actions, monitor, dns]],
    [{ domain_rules: [{ action: "monitor" }] }, [actions, ordered, monitor, dns]],
    [{ domain_rules: [{ action: "block" }] }, [actions, ordered, dns]],
  ] as const)("checks %j against the draft", (web_filter, expected) => {
    expect(requiredTags({ web_filter })).toEqual(expected);
  });
  it("checks all sections and ignores inert controls", () => {
    expect(requiredTags({ usb_control: { default_action: "allow", rules: [] }, app_control: { blocked: ["a.exe"] } })).toEqual([]);
    expect(requiredTags({ usb_control: { rules: [{}] } })).toEqual(["usb-control:v1"]);
    expect(requiredTags({ usb_control: { default_action: "block" }, app_control: { execution_rules: [{}], network_blocked: ["a.exe"] } }))
      .toEqual(["usb-control:v1", "app-control:wdac", "app-control:network"]);
  });
  it("includes offline members but skips revoked and reassigned devices, ignoring stale warnings", () => {
    const members = groupMembers([host, { ...host, status: "unregistered" }, { ...host, effective_vdom: "Other" },
      { ...host, online: false, devid: "offline" }, { ...host, host_tags: [dns], devid: "dns" }], "Default");
    expect(incompatibleMembers(members, {})).toEqual([]);
    expect(incompatibleMembers(members, { web_filter: { blocked: ["*.test.org"] } }).map(item => item.devid)).toEqual([host.devid, "offline"]);
  });
});


it("checks capabilities that active catalog decisions can generate", () => {
  expect(requiredTags({ app_catalog: { actions: { "app:a": "allow" } } })).toEqual([]);
  expect(requiredTags({ app_catalog: { actions: { "category:games": "block", "app:b": "block_network" } } }))
    .toEqual(["app-control:wdac", "app-control:network"]);
});

it("reports older agents for branding without making the optional feature block publication", () => {
  const body = { block_page: {
    organization: "Example", title: "Blocked", message: "Restricted",
    primary_color: "#123456", secondary_color: "#abcdef", show_category: true,
  } };
  expect(requiredTags(body)).toEqual(["block-page:v1"]);
  expect(incompatibleMembers([host], body)).toEqual([]);
  expect(incompatibleMembers([host], { ...body, usb_control: { default_action: "block" } })[0]?.missing).toEqual(["usb-control:v1"]);
});

it.each(cases)("matches the server for $name", ({ body, tags, missing }) => {
  const results = incompatibleMembers([{ ...host, host_tags: tags }], body);
  expect(results.flatMap(entry => entry.missing)).toEqual(missing);
});

it("keeps catalog-generated Windows rules visible to Linux administrators", () => {
  const linux = { ...host, host_tags: ["os:linux", "app-control:fapolicyd-path-hash"] };
  expect(incompatibleMembers([linux], { app_catalog: { actions: { "app:a": "block" } } })[0]?.missing)
    .toEqual(["app-control:wdac"]);
});
