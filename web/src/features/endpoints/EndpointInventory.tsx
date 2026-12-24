import { Search } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { ErrorNotice } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";
import { useLocale } from "@/lib/locale";
import { useInventory, type Application, type UsbDevice } from "@/lib/management";
import { InventoryItem } from "./InventoryItem";

const PAGE_SIZE = 10;
type Section = "applications" | "usb";
type Entry = Application | UsbDevice;

function matches(item: Entry, activeOnly: boolean, query: string) {
  if (activeOnly && !("running" in item ? item.running : item.present)) return false;
  if (!query) return true;
  const fields = "running" in item
    ? [item.name, item.publisher, item.version, item.path, item.sha256]
    : [item.product, item.manufacturer, item.vid, item.pid, item.serial, item.instance_id, item.class, ...item.drive_letters];
  return fields.some((value) => value.toLowerCase().includes(query));
}

function InventoryList({ entries, section }: { entries: Entry[]; section: Section }) {
  const { lang } = useLocale();
  const en = lang === "en";
  const apps = section === "applications";
  const searchLabel = apps ? (en ? "Search applications" : "Buscar aplicativos") : (en ? "Search USB" : "Buscar USB");
  const activeLabel = apps ? (en ? "Running" : "Em execução") : (en ? "Connected" : "Conectados");
  const [search, setSearch] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [page, setPage] = useState(1);

  if (!entries.length) return <p className="py-3 text-sm text-ink-muted">{apps
    ? (en ? "No applications reported." : "Nenhum aplicativo informado.")
    : (en ? "No USB devices reported." : "Nenhum dispositivo USB informado.")}</p>;

  const query = search.trim().toLowerCase();
  const results = entries.filter((entry) => matches(entry, activeOnly, query));
  const pages = Math.ceil(results.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(1, pages));
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = results.slice(start, start + PAGE_SIZE);

  return <>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
      <label className="relative min-w-0 grow basis-40">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-ink-muted" />
        <input type="search" aria-label={searchLabel} placeholder={searchLabel} value={search}
          className="min-h-9 w-full rounded-sm border border-control bg-surface pr-2 pl-8 text-sm"
          onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      </label>
      <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-accent" checked={activeOnly}
          onChange={(event) => { setActiveOnly(event.target.checked); setPage(1); }} />
        {activeLabel}
      </label>
    </div>
    {visible.length ? <ul className="divide-y divide-line border-y border-line">
      {visible.map((entry, index) => <InventoryItem
        key={"running" in entry ? `${entry.path}:${entry.sha256}:${start + index}` : entry.instance_id}
        entry={entry} />)}
    </ul> : null}
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-ink-muted">
      <span role="status">{visible.length
        ? `${start + 1}–${start + visible.length} ${en ? "of" : "de"} ${results.length}`
        : (en ? "No results for these filters." : "Nenhum resultado para os filtros.")}</span>
      {pages > 1 && <nav className="flex gap-2" aria-label={en ? "Inventory pages" : "Páginas do inventário"}>
        <Button size="sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>{en ? "Previous" : "Anterior"}</Button>
        <Button size="sm" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>{en ? "Next" : "Próxima"}</Button>
      </nav>}
    </div>
  </>;
}

function InventoryTabs({ applications, devices }: { applications: Application[]; devices: UsbDevice[] }) {
  const { lang } = useLocale();
  const [selected, setSelected] = useState<Section>("applications");
  const id = useId();
  const tabs = [
    { section: "applications", label: lang === "en" ? "Applications" : "Aplicativos", entries: applications },
    { section: "usb", label: "USB", entries: devices },
  ] as const;

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    let next: Section;
    switch (event.key) {
      case "Home": next = "applications"; break;
      case "End": next = "usb"; break;
      case "ArrowLeft":
      case "ArrowRight": next = selected === "usb" ? "applications" : "usb"; break;
      default: return;
    }
    event.preventDefault();
    setSelected(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  return <>
    <div role="tablist" aria-label={lang === "en" ? "Inventory type" : "Tipo de inventário"}
      className="flex gap-1 border-b border-line">
      {tabs.map(({ section, label, entries }) => (
        <button type="button" role="tab" key={section} id={`${id}-tab-${section}`}
          aria-selected={selected === section} aria-controls={`${id}-panel-${section}`}
          tabIndex={selected === section ? 0 : -1} onKeyDown={navigate} onClick={() => setSelected(section)}
          className="border-b-[3px] border-transparent px-2 py-2 text-sm text-ink-soft hover:bg-canvas focus-visible:-outline-offset-2 aria-selected:border-accent aria-selected:font-semibold aria-selected:text-rsm-blue-dark">
          {label} ({entries.length})
        </button>
      ))}
    </div>
    {tabs.map(({ section, entries }) => (
      <div key={section} id={`${id}-panel-${section}`} aria-labelledby={`${id}-tab-${section}`} role="tabpanel" hidden={selected !== section}>
        {selected === section && <InventoryList section={section} entries={entries} />}
      </div>
    ))}
  </>;
}

export function EndpointInventory({ devid }: { devid: string }) {
  const inventory = useInventory(devid);
  const { lang } = useLocale();
  const en = lang === "en";
  return <section className="mt-6 min-w-0 border-t border-line pt-5" aria-label={en ? "Endpoint inventory" : "Inventário do endpoint"}>
    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 className="text-sm font-medium">{en ? "Agent inventory" : "Inventário do agente"}</h3>
      {inventory.data && <p className="text-xs text-ink-muted">
        {en ? "Last collected" : "Última coleta"}: {formatDateTime(inventory.data.collected_at)}
      </p>}
    </div>
    {inventory.isPending && <p role="status" className="text-sm">{en ? "Loading inventory…" : "Carregando inventário…"}</p>}
    {inventory.isError && <ErrorNotice message={en ? "Could not load inventory." : "Não foi possível carregar o inventário."}
      onRetry={() => void inventory.refetch()} />}
    {inventory.data && <InventoryTabs key={devid} applications={inventory.data.applications} devices={inventory.data.usb_devices} />}
  </section>;
}
