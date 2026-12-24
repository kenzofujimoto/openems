import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";
import { formatNumber, relativeTime } from "@/lib/format";
import { initialLocale, setLang } from "@/lib/locale";

describe("console languages", () => {
  beforeEach(() => setLang("en"));
  afterEach(() => setLang("pt-BR"));

  it("defaults to English, respects the pilot and prioritizes a saved preference", () => {
    expect(initialLocale(null, undefined)).toBe("en");
    expect(initialLocale("invalid", "pt-BR")).toBe("pt-BR");
    expect(initialLocale("en", "pt-BR")).toBe("en");
    expect(initialLocale("pt-BR", "en")).toBe("pt-BR");
  });

  it("switches during sign-in without losing input and persists the choice", async () => {
    server.use(http.get("*/api/v1/auth/session", () => new HttpResponse(null, { status: 401 })));
    const user = userEvent.setup();
    renderApp();
    await user.type(await screen.findByLabelText("Username"), "Usuário");
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
    await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "pt-BR");
    expect(await screen.findByLabelText("Usuário")).toHaveValue("Usuário");
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("pt-BR");
    expect(localStorage.getItem("openems-locale")).toBe("pt-BR");
    expect(formatNumber(2345)).toBe("2.345");
  });

  it.each([
    ["/", "Overview"], ["/endpoints", "Devices"], ["/groups", "Groups"],
    ["/events", "Events"], ["/audit", "Audit"], ["/policies/web", "Web filter"],
    ["/policies/apps", "Application control"], ["/policies/usb", "USB control"],
    ["/policies/locations", "Network locations"],
  ])("translates navigation and the page at %s", async (path, title) => {
    renderApp(path);
    expect(await screen.findByRole("heading", { name: title, level: 1 })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Settings" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Devices" })).toBeInTheDocument();
    expect(formatNumber(2345)).toBe("2,345");
    expect(relativeTime("2026-10-22T12:51:00Z", Date.parse("2026-10-22T13:00:00Z"))).toBe("9 minutes ago");
  });

  it("changes language on an active route without replacing user data", async () => {
    const user = userEvent.setup();
    renderApp("/endpoints");
    await screen.findByRole("button", { name: "Open RSM-SP-001" });
    await user.type(screen.getByRole("searchbox", { name: "Search devices" }), "RSM-SP");
    await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "pt-BR");
    expect(await screen.findByRole("searchbox", { name: "Buscar endpoints" })).toHaveValue("RSM-SP");
    expect(screen.getByRole("button", { name: "Abrir RSM-SP-001" })).toBeInTheDocument();
  });

  it("retains the active policy tab and its inputs when changing language", async () => {
    const user = userEvent.setup();
    renderApp("/policies/web");
    await user.type(await screen.findByRole("searchbox", { name: "Search domains" }), "example.com");
    await user.click(screen.getByRole("tab", { name: "Schedules" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "pt-BR");
    expect(screen.getByRole("tab", { name: "Horários" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: "Domínios" }));
    expect(screen.getByRole("searchbox", { name: "Buscar domínio" })).toHaveValue("example.com");
  });

  it("keeps the selected device detail tab and the device identity intact", async () => {
    const user = userEvent.setup();
    renderApp("/endpoints/RSM-SP-001");
    await user.click(await screen.findByRole("tab", { name: "Policy" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "pt-BR");
    expect(screen.getByRole("tab", { name: "Política" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/RSM-SP-001 · grupo/)).toBeInTheDocument();
  });

  it("translates retry actions and failure explanations", async () => {
    server.use(http.get("*/api/v1/auth/session", () => HttpResponse.error()));
    renderApp();
    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot connect to the server.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
