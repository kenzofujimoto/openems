import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { session } from "@/mocks/data";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

describe("endpoint directory", () => {
  it("combines group, status and search without keeping hidden bulk targets", async () => {
    const user = userEvent.setup();
    renderApp("/endpoints");
    const selection = await screen.findByRole("checkbox", { name: "Selecionar NB-FINANCEIRO-01" });
    await user.click(selection);
    const groups = screen.getByRole("navigation", { name: "Grupos de dispositivos" });
    const strict = within(groups).getByRole("button", { name: /Strict/ });
    expect(strict).toHaveTextContent("3");
    await user.click(strict);
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.queryByRole("button", { name: "Mover selecionados" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Aplicada" }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    await user.type(screen.getByRole("searchbox", { name: "Buscar endpoints" }), "11");
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getAllByRole("row")).toHaveLength(11);
    expect(screen.getByRole("checkbox", { name: "Selecionar NB-FINANCEIRO-01" })).not.toBeChecked();
  });

  it("shows unsupported policy capabilities to a viewer without exposing assignment actions", async () => {
    server.use(http.get("*/api/v1/auth/session", () => HttpResponse.json({ ...session, role: "viewer" })));
    const user = userEvent.setup();
    renderApp("/endpoints?status=unknown");
    await screen.findByRole("button", { name: "Abrir RSM-SP-001" });
    await user.click(screen.getByRole("button", { name: "Incompatível" }));
    expect(screen.getAllByRole("row")).toHaveLength(2);
    const row = screen.getByRole("row", { name: /RSM-RJ-003/ });
    expect(row).toHaveTextContent("7.4.0");
    expect(row).toHaveTextContent("Incompatível");
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByLabelText(/Grupo de NB/)).toBeNull();
  });

  it("keeps only outstanding devices selected if a bulk move fails halfway", async () => {
    let writes = 0;
    server.use(http.post("*/api/v1/assignment_rules", () => ++writes === 1
      ? HttpResponse.json({ ok: true }) : new HttpResponse(null, { status: 500 })));
    const user = userEvent.setup();
    renderApp("/endpoints");
    const first = await screen.findByRole("checkbox", { name: "Selecionar NB-FINANCEIRO-01" });
    const second = screen.getByRole("checkbox", { name: "Selecionar NB-AUDITORIA-07" });
    await user.click(first);
    await user.click(second);
    await user.selectOptions(screen.getByLabelText("Mover selecionados para o grupo"), "Strict");
    await user.click(screen.getByRole("button", { name: "Mover selecionados" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("NB-AUDITORIA-07");
    expect(first).not.toBeChecked();
    expect(second).toBeChecked();
  });
});
