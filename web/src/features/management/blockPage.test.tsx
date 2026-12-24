import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setLang } from "@/lib/locale";
import { policyBodySchema } from "@/lib/management";
import { endpoints, session } from "@/mocks/data";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

const pixel = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const current = {
  organization: "Example", title: "Denied", message: "Restricted", contact: "help@example.com",
  footer: "Company", primary_color: "#345678", secondary_color: "#abcdef", show_category: false, logo_png: pixel,
};
const other = { web_filter: { blocked: ["test.example"] }, usb_control: { default_action: "allow", rules: [] }, future: { keep: 1 } };

function backend() {
  const writes: { body: unknown; digest: string | null; group: string }[] = [];
  const profiles = [
    { vdom: "Default", version: 3, digest: "a".repeat(64), body: other },
    { vdom: "Strict", version: 5, digest: "b".repeat(64), body: { ...other, block_page: current } },
  ];
  server.use(
    http.get("*/api/v1/profiles", () => HttpResponse.json(profiles)),
    http.post("*/api/v1/profiles/:group", async ({ request, params }) => {
      writes.push({ body: await request.json(), digest: request.headers.get("if-match"), group: String(params.group) });
      return HttpResponse.json({ vdom: params.group, version: 6, digest: "c".repeat(64) });
    }),
  );
  return writes;
}

afterEach(() => {
  window.sessionStorage.clear();
  act(() => setLang("pt-BR"));
});

describe("block page configuration", () => {
  it("checks optional fields, PNG content and limits without discarding unrelated policy sections", () => {
    expect(policyBodySchema.parse({ ...other, block_page: current })).toEqual({ ...other, block_page: current });
    expect(policyBodySchema.safeParse({ ...other, block_page: { ...current, contact: undefined, footer: "", logo_png: "" } }).success).toBe(true);
    const invalid = [
      { organization: " " }, { title: "a".repeat(101) }, { message: "m".repeat(501) }, { contact: "a".repeat(161) },
      { footer: "f".repeat(161) }, { primary_color: "#fff" }, { secondary_color: "red" }, { show_category: "yes" },
      { logo_png: btoa("not png") }, { logo_png: "a".repeat(65_537) }, { title: "blocked\u0000" },
    ];
    for (const patch of invalid) expect(policyBodySchema.safeParse({ block_page: { ...current, ...patch } }).success).toBe(false);
  });

  it("previews group changes as plain text and reviews the current scope before a conditional publication", async () => {
    const writes = backend();
    const user = userEvent.setup();
    renderApp("/settings");
    const name = await screen.findByLabelText("Organização");
    expect(name).toHaveValue("OpenEMS");
    const preview = within(screen.getByRole("region", { name: "Prévia da página de bloqueio" }));
    expect(preview.getByText("Access blocked")).toBeInTheDocument();
    expect(preview.getByText("example.com")).toBeInTheDocument();
    expect(preview.getByText("Category: Social media")).toBeInTheDocument();
    expect(screen.getByText("Escolher PNG")).toBeInTheDocument();
    await user.clear(name);
    await user.type(name, "Example Team");
    await user.click(screen.getByLabelText("Exibir categoria"));
    expect(preview.queryByText("Category: Social media")).toBeNull();
    expect(preview.getByText("Example Team")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Publicar política" }));
    const review = within(await screen.findByRole("dialog", { name: "Revisar publicação" }));
    expect(review.getByText("Default")).toBeInTheDocument();
    expect(review.getByText(/1\.0\.0/)).toBeInTheDocument();
    expect(review.getByText(/dispositivos/)).toBeInTheDocument();
    expect(writes).toHaveLength(0);
    await user.click(review.getByRole("button", { name: "Confirmar publicação" }));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]).toMatchObject({ group: "Default", digest: "a".repeat(64), body: {
      ...other, block_page: { organization: "Example Team", title: "Access blocked", show_category: false },
    } });
  });

  it("removes only the selected group's customization on restore", async () => {
    const writes = backend();
    const user = userEvent.setup();
    window.sessionStorage.setItem("openems.policy-group", "Strict");
    renderApp("/settings");
    expect(await screen.findByLabelText("Organização")).toHaveValue("Example");
    await user.click(screen.getByRole("button", { name: "Restaurar padrão OpenEMS" }));
    expect(screen.getByLabelText("Organização")).toHaveValue("OpenEMS");
    await user.click(screen.getByRole("button", { name: "Publicar política" }));
    await user.click(await screen.findByRole("button", { name: "Confirmar publicação" }));
    await waitFor(() => expect(writes).toEqual([{ group: "Strict", digest: "b".repeat(64), body: other }]));
  });

  it("keeps the logo local, rejects invalid files and loads RSM only on explicit selection", async () => {
    backend();
    const user = userEvent.setup();
    let fetches = 0;
    server.use(http.get("*/brand/rsm-logo.png", () => {
      fetches++;
      return new HttpResponse(Uint8Array.from(atob(pixel), (c) => c.charCodeAt(0)), { headers: { "Content-Type": "image/png" } });
    }));
    renderApp("/settings");
    const file = await screen.findByLabelText("Logo PNG");
    await user.upload(file, new File(["invalid"], "fake.png", { type: "image/png" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("PNG");
    expect(screen.getByRole("button", { name: "Publicar política" })).toBeDisabled();
    await user.upload(file, new File([Uint8Array.from(atob(pixel), c => c.charCodeAt(0))], "logo.png", { type: "image/png" }));
    expect(await screen.findByRole("img", { name: "OpenEMS" })).toHaveAttribute("src", "data:image/png;base64," + pixel);
    expect(fetches).toBe(0);
    await user.click(screen.getByRole("button", { name: "Usar modelo RSM" }));
    await waitFor(() => expect(screen.getByLabelText("Organização")).toHaveValue("RSM Brasil"));
    expect(fetches).toBe(1);
    await user.click(screen.getByRole("button", { name: "Remover logo" }));
    expect(screen.queryByRole("img", { name: "RSM Brasil" })).toBeNull();
  });

  it("keeps customization intact when editing web policies", async () => {
    const writes = backend();
    window.sessionStorage.setItem("openems.policy-group", "Strict");
    const user = userEvent.setup();
    renderApp("/policies/web");
    await user.click(await screen.findByRole("button", { name: "Publicar política" }));
    await user.click(await screen.findByRole("button", { name: "Confirmar publicação" }));
    await waitFor(() => expect(writes[0]?.body).toMatchObject({ block_page: current }));
  });

  it("limits branding to administrators and translates settings", async () => {
    server.use(http.get("*/api/v1/auth/session", () => HttpResponse.json({ ...session, role: "viewer" })));
    setLang("en");
    renderApp("/settings");
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Organization")).toBeNull();
    expect(screen.queryByRole("button", { name: "Publish policy" })).toBeNull();
    expect(screen.getByText("Server")).toBeInTheDocument();
  });

  it("rechecks device membership before confirming publication", async () => {
    const writes = backend();
    const user = userEvent.setup();
    renderApp("/settings");
    await user.type(await screen.findByLabelText("Organização"), " Labs");
    await user.click(screen.getByRole("button", { name: "Publicar política" }));
    const confirm = await screen.findByRole("button", { name: "Confirmar publicação" });
    server.use(http.get("*/api/v1/endpoints/index", () => HttpResponse.json(endpoints.slice(1))));
    await user.click(confirm);
    expect(await screen.findByRole("alert")).toHaveTextContent(/dispositivos do grupo mudaram/i);
    expect(writes).toHaveLength(0);
    act(() => setLang("en"));
    expect(screen.getByLabelText("Organization")).toHaveValue("OpenEMS Labs");
  });
});
