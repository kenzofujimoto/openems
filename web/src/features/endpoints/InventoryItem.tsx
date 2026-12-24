import * as Dialog from "@radix-ui/react-dialog";
import { AppWindow, Usb, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { useLocale } from "@/lib/locale";
import type { Application, UsbDevice } from "@/lib/management";

function describeItem(entry: Application | UsbDevice, en: boolean) {
  if ("running" in entry) {
    const publisher = entry.publisher || (en ? "Unverified publisher" : "Editor não verificado");
    const version = entry.version || (en ? "No version" : "Sem versão");
    return {
      Icon: AppWindow, title: entry.name || entry.path, active: entry.running,
      status: entry.running ? (en ? "Running" : "Em execução") : (en ? "Not running" : "Parado"),
      summary: `${publisher} · ${version}`,
      fields: [
        [en ? "Publisher" : "Editor", publisher],
        [en ? "Version" : "Versão", version],
        [en ? "Path" : "Caminho", entry.path],
        ["SHA-256", entry.sha256 || (en ? "No hash" : "Sem hash")],
      ],
    };
  }
  const drives = entry.drive_letters.join(", ") || (en ? "No drive" : "Sem unidade");
  return {
    Icon: Usb, title: entry.product || entry.instance_id, active: entry.present,
    status: entry.present ? (en ? "Connected" : "Conectado") : (en ? "Disconnected" : "Desconectado"),
    summary: [entry.manufacturer, drives].filter(Boolean).join(" · "),
    fields: [
      [en ? "Manufacturer" : "Fabricante", entry.manufacturer],
      [en ? "Drives" : "Unidades", drives],
      ["VID / PID", `${entry.vid || "—"} / ${entry.pid || "—"}`],
      [en ? "Serial number" : "Número de série", entry.serial],
      [en ? "Class" : "Classe", entry.class],
      [en ? "Instance ID" : "ID da instância", entry.instance_id],
      [en ? "First connection" : "Primeira conexão", formatDateTime(entry.first_seen)],
      [en ? "Last connection" : "Última conexão", formatDateTime(entry.last_seen)],
    ],
  };
}

export function InventoryItem({ entry }: { entry: Application | UsbDevice }) {
  const { lang } = useLocale();
  const en = lang === "en";
  const { Icon, title, active, status, summary, fields } = describeItem(entry, en);

  return <li>
    <Dialog.Root>
      <Dialog.Trigger className="group flex w-full min-w-0 items-center gap-2 px-1 py-2 text-left hover:bg-canvas focus-visible:-outline-offset-2">
        <Icon className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
        <span className="min-w-0 grow">
          <span className="block truncate text-sm font-medium text-ink" title={title}>{title}</span>
          <span className="block truncate text-xs text-ink-muted" title={summary}>{summary}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          <span className={cn("text-xs", active ? "text-rsm-green" : "text-ink-muted")}>{status}</span>
          <span className="text-xs font-medium text-rsm-blue group-hover:underline">{en ? "Details" : "Detalhes"}</span>
        </span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-rsm-navy/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-sm border border-line bg-surface p-4 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <Dialog.Title className="min-w-0 text-base font-semibold wrap-anywhere">{title}</Dialog.Title>
            <Dialog.Close aria-label={en ? "Close" : "Fechar"} className="shrink-0 rounded-sm p-1.5 hover:bg-canvas">
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mb-3 text-sm text-ink-muted">{status}</Dialog.Description>
          <dl className="divide-y divide-line border-t border-line text-sm">
            {fields.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-2 sm:grid-cols-[9rem_1fr]">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="min-w-0 select-text wrap-anywhere">{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </li>;
}
