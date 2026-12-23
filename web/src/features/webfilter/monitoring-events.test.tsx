import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

it("distinguishes monitored domains from blocks and filters monitoring separately", async () => {
  server.use(http.get("*/api/v1/events", () => HttpResponse.json([
    { id: "blocked", at: "2026-10-27T12:00:00Z", devid: "PC-1", kind: "web_block", detail: "blocked.example", action: "blocked", source: "dns", count: 2 },
    { id: "monitored", at: "2026-10-27T12:00:00Z", devid: "PC-1", kind: "web_monitor", detail: "observed.example", action: "monitored", source: "dns", count: 1 },
  ])));
  const user = userEvent.setup();
  renderApp("/events");
  const table = await screen.findByRole("table", { name: "Eventos dos endpoints" });
  await waitFor(() => expect(within(table).getByText("observed.example")).toBeInTheDocument());
  expect(within(table).getByText("Domínio monitorado")).toBeInTheDocument();
  expect(within(table).getByText("Site bloqueado")).toBeInTheDocument();
  await user.selectOptions(screen.getByRole("combobox", { name: "Tipo de evento" }), "web_monitor");
  expect(within(table).queryByText("blocked.example")).not.toBeInTheDocument();
  expect(within(table).getByText("observed.example")).toBeInTheDocument();
  expect(screen.getByText(/consultas DNS não comprovam visitas/i)).toBeInTheDocument();
});

it("exports only the filtered event rows with DNS context and resets the filters", async () => {
  const monitored = { id: "1", at: "2026-10-27T12:00:00Z", devid: "PC-1", kind: "web_monitor", detail: "=example", action: "monitored", source: "dns", count: 4 };
  server.use(http.get("*/api/v1/events", () => HttpResponse.json([
    monitored,
    { ...monitored, id: "2", devid: "PC-2", detail: "another.example" },
    { ...monitored, id: "3", kind: "web_block", action: "blocked", detail: "denied.example" },
  ])));
  const create = vi.fn().mockReturnValue("blob:export");
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: create });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  const user = userEvent.setup();
  renderApp("/events");
  await screen.findByRole("cell", { name: "another.example" });
  await user.selectOptions(screen.getByLabelText("Dispositivo"), "PC-1");
  await user.selectOptions(screen.getByLabelText("Tipo de evento"), "web_monitor");
  expect(screen.getByText("1 de 3 eventos")).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "DNS" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "4" })).toBeInTheDocument();
  const download = screen.getByRole("button", { name: /Exportar CSV/ });
  await user.click(download);
  const csv = await (create.mock.calls[0]?.[0] as Blob).text();
  expect(csv).toContain('"PC-1","Domínio monitorado","\'=example","DNS","4"');
  expect(csv).not.toMatch(/another|denied/);
  click.mockImplementationOnce(() => { throw new Error("save blocked"); });
  await user.click(download);
  expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível exportar");
  click.mockRestore();
  await user.type(screen.getByLabelText("Buscar eventos"), "absent");
  expect(download).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
  expect(screen.getByText("3 de 3 eventos")).toBeInTheDocument();
  expect(screen.getByLabelText("Dispositivo")).toHaveValue("");
  expect(screen.getByLabelText("Tipo de evento")).toHaveValue("");
  expect(screen.getByLabelText("Buscar eventos")).toHaveValue("");
});
