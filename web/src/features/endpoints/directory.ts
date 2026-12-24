import { z } from "zod";
import type { Endpoint } from "@/lib/schemas";
import { connectionStatus, policyStatus } from "@/lib/status";

export const platforms = ["Windows", "macOS", "Linux", "Outros"] as const;
export type Platform = (typeof platforms)[number];
export const directorySearch = z.object({
  status: z.enum(["online", "offline", "applied", "pending", "error", "unsupported"]).optional().catch(undefined),
  platform: z.enum(platforms).optional().catch(undefined),
});
export type DirectorySearch = z.infer<typeof directorySearch>;

export function osFamily(os: string): Platform {
  const name = os.toLowerCase();
  if (name.includes("windows")) return "Windows";
  if (name.includes("mac") || name.includes("darwin")) return "macOS";
  if (/ubuntu|linux|debian|fedora/.test(name)) return "Linux";
  return "Outros";
}

export function matchesStatus(endpoint: Endpoint, status: DirectorySearch["status"]): boolean {
  switch (status) {
    case undefined: return true;
    case "online": return connectionStatus(endpoint) === "online";
    case "offline": return connectionStatus(endpoint) !== "online";
    case "unsupported": return endpoint.missing_capabilities.length > 0;
    default: return policyStatus(endpoint) === status;
  }
}

export function groupCounts(endpoints: Endpoint[], published: string[]) {
  const counts = new Map(published.map((name) => [name, 0]));
  for (const { effective_vdom } of endpoints) {
    counts.set(effective_vdom, (counts.get(effective_vdom) ?? 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
}
