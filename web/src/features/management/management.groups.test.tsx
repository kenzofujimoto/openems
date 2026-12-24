import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { endpoints, rules } from "@/mocks/data";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

async function openRules() {
  const user = userEvent.setup();
  renderApp("/groups");
  await user.click(await screen.findByRole("button", { name: "Regras automáticas" }));
  await screen.findByRole("button", { name: "Editar regra audit-strict" });
  return user;
}

describe("group workflows", () => {
  it("starts with manual moves, keeping rules and the editor out of the way", async () => {
    const user = userEvent.setup();
    renderApp("/groups");
    expect(await screen.findByRole("table", { name: "Grupos de dispositivos" })).toBeVisible();
    expect(screen.queryByLabelText("Buscar regras")).toBeNull();
    expect(screen.queryByText("Salvar regra")).toBeNull();
    await user.click(screen.getByRole("link", { name: "Mover dispositivos" }));
    expect(await screen.findByLabelText("Grupo de FIN-LAPTOP-01")).toBeEnabled();
  });

  it("previews AND matches and actual moves with earlier rules, then saves a prefix with automatic defaults", async () => {
    let saved: unknown;
    server.use(
      http.get("*/api/v1/endpoints/index", () => HttpResponse.json([
        endpoints[0], { ...endpoints[1], hostname: "FIN-AUDIT-07", effective_vdom: "Default" }, endpoints[2], { ...endpoints[4], hostname: "FIN-SUPPORT-03" },
        { ...endpoints[3], hostname: "FIN-TAX-12", status: "unregistered" },
      ])),
      http.get("*/api/v1/assignment_rules", () => HttpResponse.json([
        { ...rules[0], target_vdom: "Default" },
        { ...rules[0], id: "paused", priority: 1, enabled: false, conditions: [] },
      ])),
      http.post("*/api/v1/assignment_rules", async ({ request }) => {
        saved = await request.json();
        return HttpResponse.json({ ok: true });
      }),
    );
    const user = await openRules();
    expect(screen.queryByText("Salvar regra")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Nova regra" }));
    expect(screen.getByText("Se")).toBeVisible();
    expect(screen.getByText("Então")).toBeVisible();
    expect(screen.getByLabelText("Prioridade")).not.toBeVisible();
    expect(screen.getByLabelText("Identificador da regra")).not.toBeVisible();
    expect(screen.getByLabelText("Operador da condição 1")).toHaveDisplayValue("começar com");
    await user.type(screen.getByLabelText("Valor da condição 1"), "fin-");
    await user.selectOptions(screen.getByLabelText("Grupo de destino"), "Strict");
    await user.click(screen.getByRole("button", { name: "Adicionar condição" }));
    await user.selectOptions(screen.getByLabelText("Campo da condição 2"), "os");
    expect(within(screen.getByLabelText("Operador da condição 2")).queryByText("começar com")).toBeNull();
    await user.type(screen.getByLabelText("Valor da condição 2"), "windows");
    const preview = screen.getByRole("region", { name: "Prévia" });
    expect(preview).toHaveTextContent("2 correspondências");
    expect(preview).toHaveTextContent("1 mudança de grupo");
    expect(preview).toHaveTextContent("FIN-LAPTOP-01");
    expect(preview).not.toHaveTextContent("FIN-AUDIT-07");
    await user.click(screen.getByRole("button", { name: "Salvar regra" }));
    await waitFor(() => expect(saved).toEqual({
      id: expect.stringMatching(/^rule-.+/), target_vdom: "Strict", enabled: true, priority: 100,
      conditions: [{ field: "hostname", op: "starts_with", value: "fin-" }, { field: "os", op: "contains", value: "windows" }],
    }));
    expect(await screen.findByText(/Regra .* salva\./)).toBeVisible();
    expect(screen.queryByText("Salvar regra")).toBeNull();
  });

  it("requires an explicit choice for a rule without conditions and rejects duplicate IDs", async () => {
    const user = await openRules();
    await user.click(screen.getByRole("button", { name: "Nova regra" }));
    await user.selectOptions(screen.getByLabelText("Grupo de destino"), "Strict");
    const save = screen.getByRole("button", { name: "Salvar regra" });
    expect(save).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Remover condição 1" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/todas as máquinas/i);
    expect(save).toBeDisabled();
    await user.click(screen.getByLabelText("Confirmo a regra global"));
    expect(save).toBeEnabled();
    await user.click(screen.getByText("Opções avançadas"));
    const id = screen.getByLabelText("Identificador da regra");
    await user.clear(id);
    await user.type(id, "audit-strict");
    expect(screen.getByText(/identificador já existe/i)).toBeVisible();
    expect(save).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(save).not.toBeInTheDocument();
  });

  it("shows the original group after disabling a rule and preserves edits after a failed save", async () => {
    server.use(
      http.get("*/api/v1/endpoints/index", () => HttpResponse.json([{ ...endpoints[1], vdom: "Default" }])),
      http.post("*/api/v1/assignment_rules", () => HttpResponse.error()),
    );
    const user = await openRules();
    await user.click(screen.getByRole("button", { name: "Editar regra audit-strict" }));
    await user.click(screen.getByLabelText("Regra ativa"));
    expect(screen.getByRole("region", { name: "Prévia" })).toHaveTextContent("Strict → Default");
    await user.click(screen.getByRole("button", { name: "Salvar regra" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar");
    expect(screen.getByLabelText("Regra ativa")).not.toBeChecked();
  });
});
