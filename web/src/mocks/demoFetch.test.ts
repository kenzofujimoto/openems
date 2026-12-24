import { describe, expect, it, vi } from "vitest";
import { demoFetch } from "./demoFetch";

describe("static demo transport", () => {
  it("answers with simulated sessions and devices", async () => {
    const response = await demoFetch("/api/v1/auth/session");
    expect(await response.json()).toMatchObject({ username: "labadmin" });
    const devices = await demoFetch("/api/v1/endpoints/index");
    expect(await devices.text()).toContain("FIN-LAPTOP-01");
  });

  it("never falls back to a server for unknown endpoints or other origins", async () => {
    const network = vi.spyOn(window, "fetch");
    try {
      for (const url of ["/api/v1/unknown", "https://example.org/api/v1/auth/session", "/panel/"]) {
        expect((await demoFetch(url)).ok).toBe(false);
      }
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });

  it("preserves cancellation", async () => {
    await expect(demoFetch("/api/v1/auth/session", { signal: AbortSignal.abort() }))
      .rejects.toMatchObject({ name: "AbortError" });
  });
});
