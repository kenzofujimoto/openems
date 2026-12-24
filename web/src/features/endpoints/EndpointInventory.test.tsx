import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

const target = "*/api/v1/endpoints/inventory";
const collected = "2026-10-25T12:00:00Z";
const sample = {
  devid: "RSM-SP-001", collected_at: collected,
  applications: Array.from({ length: 12 }, (_, index) => ({
    name: "Tool " + index, path: "C:\\Program\\" + index + ".exe", publisher: "Editor " + index,
    sha256: String(index).padStart(64, "a"), running: index === 11, version: "1.0",
  })),
  usb_devices: [true, false].map((present, index) => ({
    instance_id: "USBSTOR\\" + index, vid: "0781", pid: "1234", manufacturer: "Example",
    product: "Drive " + index, serial: "ABC" + index, class: "storage", drive_letters: present ? ["E:"] : [],
    present, first_seen: collected, last_seen: collected,
  })),
};

async function showInventory() {
  const user = userEvent.setup();
  renderApp("/endpoints/RSM-SP-001");
  await user.click(await screen.findByRole("tab", { name: "Inventário" }));
  const panel = within(await screen.findByRole("region", { name: "Inventário do endpoint" }));
  return { user, panel };
}

describe("endpoint inventory", () => {
  it("pages ten rows, resets the page on filtering and keeps technical data in an accessible dialog", async () => {
    server.use(http.get(target, () => HttpResponse.json(sample)));
    const { user, panel } = await showInventory();
    expect(await panel.findByRole("tab", { name: "Aplicativos (12)", selected: true })).toBeVisible();
    expect(panel.getAllByRole("listitem")).toHaveLength(10);
    expect(panel.getByRole("button", { name: "Anterior" })).toBeDisabled();
    await user.click(panel.getByRole("button", { name: "Próxima" }));
    expect(panel.getAllByRole("listitem")).toHaveLength(2);
    expect(panel.getByRole("button", { name: "Próxima" })).toBeDisabled();
    await user.click(panel.getByRole("button", { name: "Anterior" }));
    expect(panel.getByText("Tool 0")).toBeVisible();
    await user.click(panel.getByRole("button", { name: "Próxima" }));
    const search = panel.getByRole("searchbox");
    await user.type(search, "EDITOR 4");
    expect(panel.getAllByRole("listitem")).toHaveLength(1);
    expect(panel.queryByText("C:\\Program\\4.exe")).not.toBeInTheDocument();
    await user.click(panel.getByText("Tool 4"));
    const dialog = await screen.findByRole("dialog", { name: "Tool 4" });
    expect(within(dialog).getByText("C:\\Program\\4.exe")).toBeVisible();
    expect(within(dialog).getByText("4".padStart(64, "a"))).toBeVisible();
    await user.click(within(dialog).getByRole("button", { name: "Fechar" }));
    await user.click(panel.getByRole("checkbox", { name: "Em execução" }));
    expect(panel.getByText("Nenhum resultado para os filtros.")).toBeVisible();
    await user.clear(search);
    expect(panel.getAllByRole("listitem")).toHaveLength(1);
    expect(panel.getByText("Tool 11")).toBeVisible();
  });

  it("navigates by keyboard and searches USB by serial independently of the application filters", async () => {
    server.use(http.get(target, () => HttpResponse.json(sample)));
    const { user, panel } = await showInventory();
    const apps = await panel.findByRole("tab", { name: "Aplicativos (12)" });
    await user.type(panel.getByRole("searchbox"), "Tool");
    await user.click(apps);
    await user.keyboard("{ArrowRight}");
    const usb = panel.getByRole("tab", { name: "USB (2)", selected: true });
    expect(usb).toHaveFocus();
    expect(panel.getByRole("searchbox")).toHaveValue("");
    expect(panel.getAllByRole("listitem")).toHaveLength(2);
    await user.type(panel.getByRole("searchbox"), "abc1");
    expect(panel.getByText("Drive 1")).toBeVisible();
    expect(panel.queryByText("Drive 0")).not.toBeInTheDocument();
    await user.clear(panel.getByRole("searchbox"));
    await user.click(panel.getByRole("checkbox", { name: "Conectados" }));
    expect(panel.getByText("Drive 0")).toBeVisible();
    expect(panel.queryByText("Drive 1")).not.toBeInTheDocument();
    await user.click(usb);
    await user.keyboard("{Home}");
    expect(apps).toHaveFocus();
    await user.keyboard("{End}");
    expect(usb).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(apps).toHaveFocus();
  });

  it("presents inventory controls and details in English while preserving device data", async () => {
    server.use(http.get(target, () => HttpResponse.json(sample)));
    const { user } = await showInventory();
    await user.selectOptions(screen.getByRole("combobox", { name: "Idioma" }), "en");
    try {
      const panel = within(await screen.findByRole("region", { name: "Endpoint inventory" }));
      expect(await panel.findByRole("tab", { name: "Applications (12)" })).toBeVisible();
      await user.click(panel.getByRole("checkbox", { name: "Running" }));
      await user.click(panel.getByText("Tool 11"));
      const dialog = await screen.findByRole("dialog", { name: "Tool 11" });
      expect(within(dialog).getByText("Publisher")).toBeVisible();
      expect(within(dialog).getByText("Editor 11")).toBeVisible();
      await user.click(within(dialog).getByRole("button", { name: "Close" }));
    } finally {
      await user.keyboard("{Escape}");
      await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "pt-BR");
    }
  });

  it("distinguishes a failed request from an empty inventory and retries", async () => {
    server.use(http.get(target, () => HttpResponse.error(), { once: true }));
    const { user, panel } = await showInventory();
    await user.click(await panel.findByRole("button", { name: "Tentar de novo" }));
    expect(await panel.findByText("Nenhum aplicativo informado.")).toBeVisible();
    await user.click(panel.getByRole("tab", { name: "USB (0)" }));
    expect(panel.getByText("Nenhum dispositivo USB informado.")).toBeVisible();
  });
});
