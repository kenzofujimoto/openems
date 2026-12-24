import { t } from "@/lib/messages";
import { ChevronDown, Folder } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FIELD_CLASS } from "@/features/locations/LocationDialog";

const STORAGE_KEY = "openems.policy-group";
const MAX_NAME = 128;

/** The chosen group follows the administrator between policy pages in this browser tab. */
export function storedGroup(): string {
  try { return window.sessionStorage.getItem(STORAGE_KEY) || "Default"; } catch { return "Default"; }
}
export function rememberGroup(vdom: string) {
  try { window.sessionStorage.setItem(STORAGE_KEY, vdom); } catch { /* Without storage the choice still applies to this page. */ }
}

interface Group { vdom: string; version: number | null }

export function GroupPicker({ published, value, onChange, readonly }: { published: Array<{ vdom: string; version: number }>; value: string; onChange: (vdom: string) => void; readonly: boolean }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false); setQuery(""); setError(""); setName(""); setCreating(false);
    trigger.current?.focus();
  };
  const [drafts, setDrafts] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const pending = [...drafts, value].filter((vdom, index, all) => all.indexOf(vdom) === index && !published.some((group) => group.vdom === vdom));
  const groups: Group[] = [...published.map(({ vdom, version }) => ({ vdom, version })), ...pending.map((vdom) => ({ vdom, version: null }))]
    .sort((a, b) => a.vdom.localeCompare(b.vdom, "pt-BR", { sensitivity: "base" }));
  const filter = query.trim().toLocaleLowerCase("pt-BR");
  const visible = groups.filter((group) => group.vdom.toLocaleLowerCase("pt-BR").includes(filter));
  const select = (vdom: string) => { close(); onChange(vdom); };
  const create = () => {
    const candidate = name.trim();
    const existing = groups.find((group) => group.vdom.localeCompare(candidate, "pt-BR", { sensitivity: "base" }) === 0);
    if (!candidate) return setError(t("Informe o nome do grupo."));
    if (candidate.length > MAX_NAME) return setError(`${t("Use até")} ${MAX_NAME} ${t("caracteres.")}`);
    if (existing) return setError(`${t("Já existe um grupo chamado")} ${existing.vdom}.`);
    setDrafts((current) => [...current, candidate]);
    setName(""); setError(""); setCreating(false); setQuery("");
    select(candidate);
  };
  const selected = groups.find((group) => group.vdom === value);
  return <div className="relative max-w-full" onKeyDown={event => {
    if (event.key === "Escape" && open) { event.preventDefault(); close(); }
  }} onBlur={event => {
    if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} type="button" aria-label={`${t("Grupo da política:")} ${value}`} aria-expanded={open} onClick={() => open ? close() : setOpen(true)}
      className="flex h-9 max-w-full items-center gap-2 rounded-sm border border-control bg-surface px-3 text-sm hover:border-accent">
      <Folder size={16} className="shrink-0 text-ink-muted" />{t("Grupo")}
      <span className="max-w-48 truncate font-semibold">{value}</span><ChevronDown size={15} />
    </button>
    {open ? <>
    <div aria-hidden className="fixed inset-0 z-20" onClick={close} />
    <div className="absolute right-0 z-30 mt-1 w-[min(23rem,90vw)] space-y-3 rounded-sm border border-control bg-surface p-3 shadow-lg">
    <div className="flex flex-wrap items-end gap-3">
      <label className="block min-w-36 flex-1 text-sm text-ink-soft">{t("Buscar grupo")}<input className={`mt-1 ${FIELD_CLASS}`} value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      {!readonly && !creating ? <Button onClick={() => setCreating(true)}>{t("Novo grupo")}</Button> : null}
    </div>
    {creating ? <div className="flex flex-wrap items-end gap-3">
      <label className="block min-w-36 flex-1 text-sm text-ink-soft">{t("Nome do novo grupo")}<input className={`mt-1 ${FIELD_CLASS}`} value={name} maxLength={MAX_NAME + 1} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); create(); } }} /></label>
      <Button variant="primary" onClick={create}>{t("Criar grupo")}</Button>
      <Button onClick={() => { setCreating(false); setName(""); setError(""); }}>{t("Cancelar")}</Button>
    </div> : null}
    {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    <div role="radiogroup" aria-label={t("Grupo da política")} className="max-h-56 overflow-y-auto">
      {visible.map((group) => <label key={group.vdom} className={`flex cursor-pointer items-center justify-between gap-2 border-l-2 px-3 py-2 text-sm wrap-anywhere hover:bg-canvas focus-within:outline ${group.vdom === value ? "border-rsm-blue bg-rsm-blue-soft text-rsm-blue" : "border-transparent text-ink"}`}>
        <input type="radio" name="policy-group" className="sr-only" aria-label={group.vdom} checked={group.vdom === value} onChange={() => select(group.vdom)} />
        <span>{group.vdom}</span><span className="text-xs text-ink-soft">{group.version === null ? t("novo") : `v${group.version}`}</span>
      </label>)}
      {!visible.length ? <p className="text-sm text-ink-soft">{t("Nenhum grupo encontrado.")}</p> : null}
    </div>
    </div></> : null}
    {selected?.version === null ? <p className="mt-1 text-xs text-ink-soft">{t("Grupo ainda não publicado.")}</p> : null}
  </div>;
}
