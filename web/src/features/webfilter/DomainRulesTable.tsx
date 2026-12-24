import { t } from "@/lib/messages";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowDown, ArrowUp, Ban, CircleCheck, Download, Eye, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { FIELD_CLASS } from "@/features/policies/PolicyWorkspace";
import { decodeDomainCsv, encodeDomainCsv, MAX_CSV_BYTES, normalizeDomainRow, normalizeDomainRows, type DomainRow } from "@/lib/domainRules";

const ACTIONS = {get allow() { return t("Permitir"); }, get block() { return t("Bloquear"); }, get monitor() { return t("Monitorar (log)"); }};
const TONES = {allow:"bg-rsm-green-soft text-rsm-green", block:"bg-danger-soft text-danger", monitor:"bg-rsm-blue-soft text-rsm-blue-dark"};
const PAGE_SIZE = 50;

function Modal({title, description, onClose, children}: {title:string; description:string; onClose:()=>void; children:ReactNode}) {
  const [returnFocus] = useState(() => document.activeElement instanceof HTMLElement ? document.activeElement : null);
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}><Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-40 bg-rsm-navy/30" />
    <Dialog.Content onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus?.focus(); }} className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-sm border border-line bg-surface p-5 text-ink shadow-xl">
      <div className="relative"><div><Dialog.Title className="-mx-5 -mt-5 bg-accent px-5 py-3 text-base font-semibold text-white">{title}</Dialog.Title><Dialog.Description className="mt-4 text-sm text-ink-muted">{description}</Dialog.Description></div><Dialog.Close aria-label={t("Fechar")} className="absolute top-2 right-0 rounded p-1 text-white focus-visible:outline-2 focus-visible:outline-rsm-blue"><X className="size-5" aria-hidden="true" /></Dialog.Close></div>
      {children}
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}

interface DomainRulesTableProps {
  rows: DomainRow[];
  publishedRows?: DomainRow[];
  onChange: (rows: DomainRow[]) => void;
  readonly: boolean;
}

export function DomainRulesTable({ rows, publishedRows = rows, onChange, readonly }: DomainRulesTableProps) {
  const uploadId = useId();
  const [editing, setEditing] = useState<{index:number|null; row:DomainRow; quick:boolean}|null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [preview, setPreview] = useState<DomainRow[]|null>(null);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [reading, setReading] = useState(false);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const filtered = rows.map((row,index) => ({row,index})).filter(({row}) => row.domain.includes(search.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const message = (error:unknown) => error instanceof Error ? error.message : t("Não foi possível concluir a operação.");
  const move = (index:number, offset:number) => {
    const current = rows[index]; const adjacent = rows[index+offset];
    if (!current || !adjacent) { setError(t("Não foi possível mover essa regra. Confira a tabela.")); return; }
    const next = [...rows]; [next[index], next[index+offset]] = [adjacent,current]; onChange(next);
  };
  const startEdit = (index:number|null, quick = false) => {
    const row:DomainRow|undefined = index === null ? {domain:"",type:"simple",action:"block"} : rows[index];
    if (!row) { setError(t("Não foi possível editar essa regra. Confira a tabela.")); return; }
    setDialogError(""); setEditing({index,row:{...row},quick});
  };
  const simpleBlocks = rows.every((row) => row.type === "simple" && row.action === "block");

  return <>
    <header className="flex flex-wrap items-center justify-between gap-2 p-4">
      <div>
        <h2 className="text-base font-semibold text-ink">{simpleBlocks ? t("Sites bloqueados") : t("Regras de domínio")}</h2>
        <p className="mt-1 text-xs text-ink-muted">
          {simpleBlocks ? t("Cada regra inclui o domínio e a versão com www.") : t("A primeira regra correspondente define a ação. Mova as regras para ajustar a prioridade.")}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!readonly ? <><Button size="sm" onClick={() => startEdit(null)}><Plus className="size-4" aria-hidden="true" />{t("Regra avançada")}</Button>
          <label htmlFor={uploadId} className="inline-flex cursor-pointer items-center gap-2 h-8 rounded-sm border border-control bg-surface px-3 text-sm has-focus-visible:outline-2 has-focus-visible:outline-rsm-blue"><Upload className="size-4" aria-hidden="true" />{t("Importar CSV")}<input id={uploadId} aria-label={t("Importar CSV")} type="file" accept=".csv,text/csv" disabled={reading} className="sr-only" onChange={async (event) => {
            const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
            setError(""); setReading(true);
            try {
              if (file.size > MAX_CSV_BYTES) throw new Error(t("O CSV deve ter no máximo 2 MB."));
              const imported = decodeDomainCsv(await file.text());
              normalizeDomainRows([...rows, ...imported]); setPreview(imported);
            } catch (error) { setError(message(error)); } finally { setReading(false); }
          }} /></label></> : null}
        <Button size="sm" onClick={() => {
          let url:string|undefined; setError("");
          try { url=URL.createObjectURL(new Blob([encodeDomainCsv(rows)], {type:"text/csv;charset=utf-8"})); const link=document.createElement("a"); link.href=url; link.download="openems-domain-rules.csv"; link.click(); }
          catch (error) { setError(message(error)); } finally { if (url) URL.revokeObjectURL(url); }
        }}><Download className="size-4" aria-hidden="true" />{t("Exportar CSV")}</Button>
      </div>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-2 bg-toolbar px-3 py-2">
      {!readonly && <Button size="sm" onClick={() => startEdit(null,true)}><Plus className="size-4" aria-hidden="true" />{t("Bloquear site")}</Button>}
      <input
        type="search"
        aria-label={t("Buscar domínio")}
        placeholder={t("Buscar domínio")}
        className="h-8 min-w-0 flex-1 rounded-sm bg-surface px-3 text-sm text-ink sm:max-w-64"
        value={search}
        onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
        onChange={(event) => { setSearch(event.target.value); setPage(0); }}
      />
    </div>
    {reading ? <p role="status" className="p-3 text-sm text-ink-muted">{t("Lendo CSV…")}</p> : null}
    {error ? <p role="alert" className="bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}
    <div className="overflow-x-auto">
      <table aria-label={t("Regras de domínio")} className="w-full text-left text-[13px]">
        <thead className="bg-canvas text-ink-soft">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold">{t("Domínio")}</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">{t("Ação")}</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">{t("Publicação")}</th>
            {!readonly && <th scope="col" className="px-4 py-2.5 text-right font-semibold">{t("Gerenciar")}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-y border-line">
          {visible.map(({row,index}) => {
            const original = publishedRows[index];
            const published = original?.domain === row.domain && original.type === row.type && original.action === row.action;
            const Icon = { allow: CircleCheck, monitor: Eye, block: Ban }[row.action];
            return <tr key={`${row.type}:${row.domain}`} className="hover:bg-canvas">
              <td className="px-4 py-2 font-semibold text-ink">
                <span className="mr-3 text-xs font-normal text-ink-muted" title={t("Ordem")}>{index + 1}</span>
                {row.domain}
                {row.type === "wildcard" && <span className="ml-2 text-xs font-normal text-ink-soft">Wildcard</span>}
              </td>
              <td className="px-4 py-2">
                <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold whitespace-nowrap ${TONES[row.action]}`}>
                  <Icon className="size-3.5" aria-hidden="true" />{ACTIONS[row.action]}
                </span>
              </td>
              <td className={`px-4 py-2 ${published ? "text-ink-soft" : "text-warning"}`}>{published ? t("Publicada") : t("Rascunho")}</td>
              {!readonly && <td className="px-4 py-1.5">
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" className="px-2" aria-label={`${t("Mover")} ${row.domain} ${t("para cima")}`} disabled={index === 0} onClick={() => move(index,-1)}><ArrowUp className="size-4" aria-hidden="true" /></Button>
                  <Button size="sm" variant="ghost" className="px-2" aria-label={`${t("Mover")} ${row.domain} ${t("para baixo")}`} disabled={index === rows.length-1} onClick={() => move(index,1)}><ArrowDown className="size-4" aria-hidden="true" /></Button>
                  <Button size="sm" variant="ghost" className="px-2" aria-label={`${t("Editar")} ${row.domain}`} onClick={() => startEdit(index)}><Pencil className="size-4" aria-hidden="true" /></Button>
                  <Button size="sm" className="px-2 text-xs hover:border-danger hover:bg-danger-soft hover:text-danger" aria-label={`${t("Excluir")} ${row.domain}`} onClick={() => setRemoving(index)}>
                    <Trash2 className="size-3.5" aria-hidden="true" /><span className="hidden sm:inline">{t("Remover")}</span>
                  </Button>
                </div>
              </td>}
            </tr>;
          })}
          {!visible.length && <tr><td colSpan={readonly ? 3 : 4} className="px-3 py-8 text-center text-ink-muted">{rows.length ? t("Nenhum domínio encontrado.") : t("Nenhuma regra. Adicione um domínio ou importe um CSV.")}</td></tr>}
        </tbody>
      </table>
    </div>
    <footer className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-ink-muted">
      <span>{filtered.length} {t("de")} {rows.length} {rows.length === 1 ? t("regra") : t("regras")}</span>
      {pages > 1 && <nav aria-label={t("Páginas dos domínios")} className="flex items-center gap-3">
        <Button size="sm" disabled={currentPage === 0} onClick={() => setPage(currentPage-1)}>{t("Anterior")}</Button>
        <span>{t("Página")} {currentPage+1} {t("de")} {pages}</span>
        <Button size="sm" disabled={currentPage === pages-1} onClick={() => setPage(currentPage+1)}>{t("Próxima")}</Button>
      </nav>}
      <details className="max-w-xl">
        <summary className="cursor-pointer text-right">{t("Tipos de regra e formato CSV")}</summary>
        <p className="mt-2">{t("Simples inclui o domínio e www. Wildcard inclui também os subdomínios. Permitir não registra a consulta. Bloquear registra a tentativa. Monitorar permite e registra a consulta DNS.")}</p>
        <p className="mt-1">{t("Use o cabeçalho")} <code>domain,type,action</code>{t(", tipos simple ou wildcard e ações allow, block ou monitor.")}</p>
      </details>
    </footer>
    {removing !== null && !readonly && <Modal
      title={t("Remover regra")}
      description={`${t("Remover")} ${rows[removing]?.domain} ${t("da lista? A alteração só entra em vigor após publicar.")}`}
      onClose={() => setRemoving(null)}
    >
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button onClick={() => setRemoving(null)}>{t("Cancelar")}</Button>
        <Button variant="primary" onClick={() => {
          onChange(rows.filter((_, index) => index !== removing));
          setRemoving(null);
        }}>{t("Remover do rascunho")}</Button>
      </div>
    </Modal>}
    {editing && !readonly ? <Modal title={editing.quick ? t("Bloquear site") : editing.index === null ? t("Regra avançada") : t("Editar domínio")} description={editing.quick ? t("Digite apenas o domínio, sem https:// e sem caminhos.") : t("A regra só é enviada aos agentes ao publicar a política.")} onClose={() => setEditing(null)}>
      <form className="mt-5 space-y-4" onSubmit={(event) => {
        event.preventDefault(); event.stopPropagation(); setDialogError("");
        try {
          const row = normalizeDomainRow(editing.row);
          if (editing.quick) row.domain = row.domain.replace(/^www\./, "");
          const next = editing.index === null ? [...rows,row] : rows.map((value,index) => index === editing.index ? row : value);
          onChange(normalizeDomainRows(next));
          setSearch("");
          setPage(Math.floor((editing.index ?? rows.length) / PAGE_SIZE));
          setEditing(null);
        }
        catch (error) { setDialogError(message(error)); }
      }}>
        <label className="block text-sm">{t("Domínio")}<input autoFocus className={`mt-1 ${FIELD_CLASS}`} value={editing.row.domain} maxLength={253} placeholder="example.com" onChange={(event) => setEditing({...editing,row:{...editing.row,domain:event.target.value}})} /></label>
        {!editing.quick && <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm">{t("Tipo")}<select aria-label={t("Tipo")} className={`mt-1 ${FIELD_CLASS}`} value={editing.row.type} onChange={(event) => setEditing({...editing,row:{...editing.row,type:event.target.value as DomainRow["type"]}})}><option value="simple">{t("Simples (normal)")}</option><option value="wildcard">Wildcard</option></select></label>
          <label className="block text-sm">{t("Ação")}<select aria-label={t("Ação")} className={`mt-1 ${FIELD_CLASS}`} value={editing.row.action} onChange={(event) => setEditing({...editing,row:{...editing.row,action:event.target.value as DomainRow["action"]}})}>{Object.entries(ACTIONS).map(([action,label]) => <option key={action} value={action}>{label}</option>)}</select></label></div>}
        {dialogError ? <p role="alert" className="text-sm text-danger">{dialogError}</p> : null}
        <div className="flex flex-wrap justify-end gap-2"><Button onClick={() => setEditing(null)}>{t("Cancelar")}</Button><Button type="submit" variant="primary">{editing.quick ? t("Adicionar ao rascunho") : t("Salvar domínio")}</Button></div>
      </form>
    </Modal> : null}
    {preview && !readonly ? <Modal title={t("Prévia da importação")} description={t("Os registros serão adicionados ao fim da tabela. Revise a ordem antes de publicar.")} onClose={() => setPreview(null)}>
      <ul className="my-4 max-h-60 space-y-2 overflow-y-auto text-sm">{preview.slice(0,20).map((row) => <li key={`${row.type}:${row.domain}`}>{row.domain} · {row.type === "simple" ? t("Simples") : "Wildcard"} · {ACTIONS[row.action]}</li>)}</ul>
      {preview.length > 20 ? <p className="mb-4 text-sm text-ink-muted">{t("Mais")} {preview.length-20} {t("registros validados. Total:")} {preview.length}.</p> : null}
      <div className="flex flex-wrap justify-end gap-2"><Button onClick={() => setPreview(null)}>{t("Cancelar")}</Button><Button variant="primary" onClick={() => {
        try {onChange(normalizeDomainRows([...rows,...preview])); setPreview(null); setError("");} catch (error) {setError(message(error)); setPreview(null);}
      }}>{t("Importar")} {preview.length} {preview.length === 1 ? t("domínio") : t("domínios")}</Button></div>
    </Modal> : null}
  </>;
}
