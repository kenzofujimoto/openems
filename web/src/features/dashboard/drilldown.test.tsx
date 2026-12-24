import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

describe("fleet overview", () => {
  it("opens the directory filtered by the selected indicator", async () => {
    const user = userEvent.setup();
    renderApp("/");
    const errors = await screen.findByRole("group", { name: "Erros de aplicação" });
    await user.click(await within(errors).findByRole("link"));
    await screen.findByRole("button", { name: "Abrir LAB-SP-002" });
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Erro" })).toHaveAttribute("aria-pressed", "true");
  });

  it("uses the same platform classification for summaries and directory filters", async () => {
    const user = userEvent.setup();
    renderApp("/");
    await user.click(await screen.findByRole("link", { name: /Linux/ }));
    await screen.findByRole("button", { name: "Abrir LAB-SP-007" });
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getByLabelText("Sistema operacional")).toHaveValue("Linux");
    await user.selectOptions(screen.getByLabelText("Sistema operacional"), "");
    expect(screen.getAllByRole("row")).toHaveLength(11);
  });

  it("links to policy exceptions and lets operators isolate block series", async () => {
    const user = userEvent.setup();
    renderApp("/");
    const usb = await screen.findByRole("button", { name: "USB" });
    await user.click(usb);
    expect(usb).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("link", { name: /Pendente/ })).toHaveAttribute("href", "/endpoints?status=pending");
    expect(within(screen.getByRole("group", { name: "Bloqueios (7 dias)" })).getByRole("link")).toHaveAttribute("href", "/events");
  });

  it("distinguishes failed event requests from an empty event feed", async () => {
    server.use(http.get("*/api/v1/events", () => new HttpResponse(null, { status: 500 })));
    renderApp("/");
    expect(await screen.findByText("Não foi possível carregar os eventos.")).toBeInTheDocument();
    expect(screen.queryByText("Nenhum evento recente.")).toBeNull();
  });
});
