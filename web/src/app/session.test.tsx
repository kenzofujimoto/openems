import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { z } from "zod";
import { apiDownload, apiFetch } from "@/lib/api";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

const denied = () => HttpResponse.json({ detail: "authentication required" }, { status: 401 });

async function openDevices() {
  const { queryClient } = renderApp("/endpoints");
  await screen.findByRole("button", { name: "Abrir LAB-SP-001" });
  await waitFor(() => expect(queryClient.getQueryData(["profiles"])).toBeDefined());
  return queryClient;
}

describe("expired panel sessions", () => {
  it("drops protected data on concurrent 401s, then reopens the same route for another account", async () => {
    const user = userEvent.setup();
    const client = await openDevices();
    window.sessionStorage.setItem("openems.policy-group", "Private");
    server.use(
      http.get("*/api/v1/endpoints/index", denied),
      http.get("*/api/v1/profiles", denied),
    );
    await act(() => client.refetchQueries({ predicate: (query) => query.queryKey[0] !== "session" }));
    expect(client.getQueryData(["session"])).toBeNull();
    expect(client.getQueryData(["endpoints"])).toBeUndefined();
    expect(client.getQueryData(["profiles"])).toBeUndefined();
    expect(window.sessionStorage.getItem("openems.policy-group")).toBeNull();
    expect(await screen.findByText(/sessão expirou/i)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

    const csrf: Array<string | null> = [];
    server.use(
      http.post("*/api/v1/auth/login", ({ request }) => {
        csrf.push(request.headers.get("x-csrf-token"));
        return csrf.length === 1 ? denied() : HttpResponse.json({ username: "reader", role: "viewer", csrf_token: "new" });
      }),
      http.get("*/api/v1/endpoints/index", () => HttpResponse.json([])),
      http.get("*/api/v1/profiles", () => HttpResponse.json([])),
    );
    await user.type(screen.getByLabelText("Usuário"), "reader");
    await user.type(screen.getByLabelText("Senha"), "wrong");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Usuário ou senha inválidos");
    await user.clear(screen.getByLabelText("Senha"));
    await user.type(screen.getByLabelText("Senha"), "right");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("heading", { name: "Dispositivos" })).toBeInTheDocument();
    await waitFor(() => expect(client.getQueryData(["endpoints"])).toEqual([]));
    expect(screen.queryByText("LAB-SP-001")).not.toBeInTheDocument();
    expect(csrf).toEqual([null, null]);
    expect(client.getMutationCache().getAll()).toHaveLength(0);
  });

  it("treats a revoked session during validation as expiry and cancels an outstanding write", async () => {
    const client = await openDevices();
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    let signal: AbortSignal | undefined;
    server.use(
      http.post("*/api/v1/write", async ({ request }) => {
        signal = request.signal;
        await pending;
        return HttpResponse.json({ ok: true });
      }),
      http.get("*/api/v1/auth/session", denied),
    );
    const write = apiFetch("/api/v1/write", z.unknown(), { method: "POST" }).catch((error: unknown) => error);
    try {
      await waitFor(() => expect(signal).toBeDefined());
      await act(() => client.refetchQueries({ queryKey: ["session"] }));
      expect(signal?.aborted).toBe(true);
      expect(client.getQueryData(["endpoints"])).toBeUndefined();
      expect(await screen.findByText(/sessão expirou/i)).toBeInTheDocument();
      await expect(apiFetch("/api/v1/write", z.unknown(), { method: "POST" })).rejects.toMatchObject({ status: 401 });
    } finally {
      release();
    }
    expect(await write).toBeInstanceOf(Error);
  });

  it.each(["write", "download"])("handles 401 from a direct %s without a query observer", async (action) => {
    const client = await openDevices();
    server.use(http.post("*/api/v1/write", denied));
    await act(async () => {
      const request = action === "write"
        ? apiFetch("/api/v1/write", z.unknown(), { method: "POST" })
        : apiDownload("/api/v1/write", "test.zip", {});
      await expect(request).rejects.toMatchObject({ status: 401 });
    });
    expect(client.getQueryData(["session"])).toBeNull();
    expect(await screen.findByText(/sessão expirou/i)).toBeInTheDocument();
  });

  it("requires a fresh sign-in when another tab changes the account", async () => {
    const client = await openDevices();
    server.use(http.get("*/api/v1/auth/session", () => HttpResponse.json({
      username: "other", role: "viewer", csrf_token: "other-session",
    })));
    await act(() => client.refetchQueries({ queryKey: ["session"] }));
    expect(client.getQueryData(["endpoints"])).toBeUndefined();
    expect(client.getQueryData(["profiles"])).toBeUndefined();
    expect(await screen.findByRole("heading", { name: "Entrar" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("allows retry after a temporary session check failure without switching accounts", async () => {
    const user = userEvent.setup();
    const client = await openDevices();
    server.use(http.get("*/api/v1/auth/session", () => HttpResponse.error(), { once: true }));
    await act(() => client.refetchQueries({ queryKey: ["session"] }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sem conexão com o servidor.");
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(client.getQueryData(["session"])).toMatchObject({ username: "labadmin" });
    expect(screen.getByRole("button", { name: "Abrir LAB-SP-001" })).toBeInTheDocument();
  });

  it("keeps the signed-in account on forbidden or invalid responses", async () => {
    const client = await openDevices();
    for (const response of [new HttpResponse(null, { status: 403 }), HttpResponse.json({ bad: true }), HttpResponse.error()]) {
      server.use(http.get("*/api/v1/endpoints/index", () => response));
      await act(() => client.refetchQueries({ queryKey: ["endpoints"] }));
      expect(client.getQueryData(["session"])).toMatchObject({ username: "labadmin" });
      expect(screen.queryByLabelText("Senha")).not.toBeInTheDocument();
    }
  });
});
