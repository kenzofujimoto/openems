import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { endpoints, session } from "@/mocks/data";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

describe("endpoint directory", () => {
  it("combines group, status and search without keeping hidden bulk targets", async () => {
    const user = userEvent.setup();
    renderApp("/endpoints");
    const selection = await screen.findByRole("checkbox", { name: "Selecionar NB-FINANCEIRO-01" });
    await user.click(selection);
    const toolbar = within(screen.getByRole("group", { name: "Busca e filtros" }));
    expect(toolbar.getByLabelText("Sistema operacional")).toBeInTheDocument();
    expect(toolbar.getByLabelText("Buscar endpoints")).toBeInTheDocument();
    const groups = toolbar.getByRole("combobox", { name: "Filtrar por grupo" });
    await user.selectOptions(groups, within(groups).getByRole("option", { name: "Strict (3)" }));
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.queryByRole("button", { name: "Mover selecionados" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Aplicada" }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    await user.type(screen.getByRole("searchbox", { name: "Buscar endpoints" }), "11");
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getAllByRole("row")).toHaveLength(11);
    expect(screen.getByRole("checkbox", { name: "Selecionar NB-FINANCEIRO-01" })).not.toBeChecked();
  });

  it("distinguishes ungrouped devices, empty published groups and all groups", async () => {
    server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.json([
      { ...endpoints[0], effective_vdom: "" }, endpoints[1],
    ])));
    const user = userEvent.setup();
    renderApp("/endpoints");
    const groups = await screen.findByRole("combobox", { name: "Filtrar por grupo" });
    await user.selectOptions(groups, within(groups).getByRole("option", { name: "Sem grupo (1)" }));
    expect(screen.getByRole("button", { name: "Abrir RSM-SP-001" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(2);
    await user.selectOptions(groups, within(groups).getByRole("option", { name: "Default (0)" }));
    expect(screen.getByText("Nenhum endpoint corresponde aos filtros.")).toBeInTheDocument();
    await user.selectOptions(groups, within(groups).getByRole("option", { name: "Todos os grupos (2)" }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("keeps stale device names visible but pauses moves until a retry succeeds", async () => {
    const user = userEvent.setup();
    const { queryClient } = renderApp("/endpoints");
    const move = await screen.findByLabelText("Grupo de NB-FINANCEIRO-01");
    await waitFor(() => expect(move).toBeEnabled());
    server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.error(), { once: true }));
    await queryClient.refetchQueries({ queryKey: ["endpoints"] });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Sem conexão com o servidor.");
    expect(alert).toHaveTextContent(/desatualizados/i);
    expect(screen.getByText("NB-FINANCEIRO-01")).toBeVisible();
    expect(move).toBeDisabled();
    await user.click(within(alert).getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(move).toBeEnabled());
    expect(screen.queryByRole("alert")).toBeNull();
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
