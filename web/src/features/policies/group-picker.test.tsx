import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { endpoints } from "@/mocks/data";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

const usb = { default_action: "allow", rules: [] };
const profiles = [
  { vdom: "Default", version: 2, digest: "a".repeat(64), body: { web_filter: { blocked: ["default.example"] }, usb_control: usb } },
  { vdom: "BPO", version: 1, digest: "b".repeat(64), body: { web_filter: { blocked: ["bpo.example"] }, usb_control: usb } },
  { vdom: "TI", version: 3, digest: "c".repeat(64), body: { web_filter: { blocked: ["ti.example"] }, usb_control: usb } },
];

function backend() {
  const writes: Array<{ vdom: string; match: string | null }> = [];
  server.use(
    http.get("*/api/v1/profiles", () => HttpResponse.json(profiles)),
    http.post("*/api/v1/profiles/:vdom", ({ request, params }) => {
      writes.push({ vdom: String(params.vdom), match: request.headers.get("if-match") });
      return HttpResponse.json({ vdom: String(params.vdom), version: 1, digest: "d".repeat(64), warnings: [] });
    }),
  );
  return writes;
}

afterEach(() => { window.sessionStorage.clear(); });

describe("policy group picker", () => {
  it("lists published groups and loads the chosen group's policy before publishing to it", async () => {
    const writes = backend();
    const user = userEvent.setup();
    renderApp("/policies/web");
    await user.click(await screen.findByRole("button", { name: "Grupo da política: Default" }));
    const groups = await screen.findByRole("radiogroup", { name: "Grupo da política" });
    expect(within(groups).getAllByRole("radio").map((radio) => radio.getAttribute("aria-label"))).toEqual(["BPO", "Default", "TI"]);
    expect(within(groups).getByRole("radio", { name: "Default" })).toBeChecked();
    expect(within(groups).getByText("v3")).toBeInTheDocument();
    await user.click(within(groups).getByRole("radio", { name: "BPO" }));
    expect(await screen.findByRole("button", { name: "Editar bpo.example" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar default.example" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Publicar política" }));
    expect(writes).toEqual([]);
    await user.click(await screen.findByRole("button", { name: "Confirmar publicação" }));
    await waitFor(() => expect(writes).toEqual([{ vdom: "BPO", match: "b".repeat(64) }]));
  });

  it("creates a new group in one step and publishes its first profile without a digest precondition", async () => {
    const writes = backend();
    const user = userEvent.setup();
    renderApp("/policies/web");
    await user.click(await screen.findByRole("button", { name: "Grupo da política: Default" }));
    await screen.findByRole("radiogroup", { name: "Grupo da política" });
    await user.click(screen.getByRole("button", { name: "Novo grupo" }));
    await user.type(screen.getByLabelText("Nome do novo grupo"), "Auditoria");
    await user.click(screen.getByRole("button", { name: "Criar grupo" }));
    await user.click(screen.getByRole("button", { name: "Grupo da política: Auditoria" }));
    const created = screen.getByRole("radio", { name: "Auditoria" });
    expect(created).toBeChecked();
    await user.keyboard("{Escape}");
    expect(screen.getByText(/ainda não publicado/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Publicar política" }));
    expect(writes).toEqual([]);
    await user.click(await screen.findByRole("button", { name: "Confirmar publicação" }));
    await waitFor(() => expect(writes).toEqual([{ vdom: "Auditoria", match: null }]));
  });

  it("rejects empty or duplicate group names without changing the selection", async () => {
    backend();
    const user = userEvent.setup();
    renderApp("/policies/web");
    await user.click(await screen.findByRole("button", { name: "Grupo da política: Default" }));
    await screen.findByRole("radiogroup", { name: "Grupo da política" });
    await user.click(screen.getByRole("button", { name: "Novo grupo" }));
    await user.type(screen.getByLabelText("Nome do novo grupo"), "bpo");
    await user.click(screen.getByRole("button", { name: "Criar grupo" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Já existe um grupo chamado BPO.");
    await user.clear(screen.getByLabelText("Nome do novo grupo"));
    await user.type(screen.getByLabelText("Nome do novo grupo"), "   ");
    await user.click(screen.getByRole("button", { name: "Criar grupo" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Informe o nome do grupo.");
    expect(screen.getByRole("radio", { name: "Default" })).toBeChecked();
  });

  it("filters the group list without changing the selected group", async () => {
    backend();
    const user = userEvent.setup();
    renderApp("/policies/web");
    await user.click(await screen.findByRole("button", { name: "Grupo da política: Default" }));
    const groups = await screen.findByRole("radiogroup", { name: "Grupo da política" });
    await user.type(screen.getByLabelText("Buscar grupo"), "t");
    expect(within(groups).getAllByRole("radio").map((radio) => radio.getAttribute("aria-label"))).toEqual(["Default", "TI"]);
    expect(within(groups).getByRole("radio", { name: "Default" })).toBeChecked();
  });

  it("keeps the chosen group when moving to another policy page", async () => {
    backend();
    const user = userEvent.setup();
    renderApp("/policies/web");
    await user.click(await screen.findByRole("button", { name: "Grupo da política: Default" }));
    await user.click(await screen.findByRole("radio", { name: "TI" }));
    cleanup();
    renderApp("/policies/usb");
    await user.click(await screen.findByRole("button", { name: "Grupo da política: TI" }));
    expect(await screen.findByRole("radio", { name: "TI" })).toBeChecked();
  });
});


describe("policy publication safeguards", () => {
  it("prevents an unsupported draft even if the last publication had no warnings", async () => {
    const writes = backend();
    const user = userEvent.setup();
    server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.json([{ ...endpoints[0], host_tags: [] }])));
    renderApp("/policies/usb");
    await user.selectOptions(await screen.findByLabelText("Ação padrão para armazenamento"), "block");
    await user.click(screen.getByRole("button", { name: "Publicar política" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("NB-FINANCEIRO-01");
    expect(alert).toHaveTextContent("usb-control:v1");
    expect(screen.queryByRole("button", { name: "Confirmar publicação" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Descartar alterações" }));
    expect(await screen.findByLabelText("Ação padrão para armazenamento")).toHaveValue("allow");
    expect(writes).toEqual([]);
  });

  it("reviews the target and checks membership again before writing", async () => {
    const writes = backend();
    const user = userEvent.setup();
    let tags = ["usb-control:v1"];
    server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.json([{ ...endpoints[0], host_tags: tags }])));
    renderApp("/policies/usb");
    await user.selectOptions(await screen.findByLabelText("Ação padrão para armazenamento"), "block");
    await user.click(screen.getByRole("button", { name: "Publicar política" }));
    const review = await screen.findByRole("dialog");
    expect(review).toHaveTextContent("Default");
    expect(review).toHaveTextContent("1 dispositivo");
    tags = [];
    await user.click(within(review).getByRole("button", { name: "Confirmar publicação" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("usb-control:v1");
    expect(writes).toEqual([]);
  });

  it("does not allow publication when the inventory cannot be checked", async () => {
    const writes = backend();
    server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.error()));
    renderApp("/policies/web");
    expect(await screen.findByRole("button", { name: "Publicar política" })).toBeDisabled();
    expect(await screen.findByText(/Não foi possível verificar os dispositivos/)).toBeVisible();
    expect(writes).toEqual([]);
  });

  it("distinguishes a new version with identical digest and clears pending only on exact confirmation", async () => {
    backend();
    const profile = profiles[0];
    if (!profile) throw new Error("Missing Default fixture");
    const { vdom, version, digest } = profile;
    const member = { ...endpoints[0], desired_profile: { vdom, version, digest }, applied_digest: digest, config_version: 1 };
    server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.json([member])));
    const { queryClient } = renderApp("/policies/web");
    expect(await screen.findByText("Pendente")).toBeVisible();
    member.config_version = version;
    await queryClient.refetchQueries({ queryKey: ["endpoints"] });
    expect(await screen.findByText("Aplicada")).toBeVisible();
    member.last_error = "error";
    await queryClient.refetchQueries({ queryKey: ["endpoints"] });
    expect(await screen.findByText("Com erro")).toBeVisible();
  });
});


it("requires a new review when the registered targets change", async () => {
  const writes = backend();
  const user = userEvent.setup();
  let devices = endpoints.slice(0, 1);
  server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.json(devices)));
  renderApp("/policies/web");
  await user.click(await screen.findByRole("button", { name: "Publicar política" }));
  const confirm = await screen.findByRole("button", { name: "Confirmar publicação" });
  devices = [];
  await user.click(confirm);
  expect(await screen.findByRole("alert")).toHaveTextContent("dispositivos do grupo mudaram");
  expect(writes).toEqual([]);
});
