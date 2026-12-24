import { t } from "@/lib/messages";
import { useState } from "react";
import { ErrorNotice, InfoNotice } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { CardHeader } from "@/components/ui/Card";
import { formatNumber } from "@/lib/format";
import { useAppCatalog, useAppCatalogSearch } from "@/lib/management";
import { FIELD_CLASS } from "./PolicyWorkspace";

export type CatalogAction = "allow" | "block" | "block_network";
export const CATALOG_ACTIONS: readonly CatalogAction[] = ["allow", "block", "block_network"];
export type CatalogActions = Record<string, CatalogAction>;

const actionLabels = { get allow() { return t("Permitir"); }, get block() { return t("Bloquear"); }, get block_network() { return t("Bloquear rede"); } };
const machines = (count: number) => `${formatNumber(count)} ${count === 1 ? t("máquina") : t("máquinas")}`;
const rowClass = "flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px] hover:bg-canvas";

interface DecisionProps {
  name: string;
  label: string;
  value: CatalogAction | undefined;
  onChange: (value: CatalogAction | undefined) => void;
  disabled?: boolean;
  readonly: boolean;
}

function Decision({ name, label, value, onChange, disabled, readonly }: DecisionProps) {
  return <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={`${t("Decisão para")} ${label}`}>
    {[undefined, ...CATALOG_ACTIONS].map((option) => {
      const text = option ? actionLabels[option] : t("Sem regra");
      const inactive = readonly || (disabled && (option === "block" || option === "block_network"));
      return <label key={text} className={`inline-flex min-h-8 items-center gap-1.5 rounded-sm border px-2 text-xs ${inactive ? "cursor-default" : "cursor-pointer hover:border-accent"} ${value === option ? "border-accent bg-rsm-blue-soft font-medium text-rsm-blue-dark" : "border-line text-ink-soft"}`}>
        <input type="radio" className="accent-accent" name={name} aria-label={`${text} ${label}`}
          checked={value === option} disabled={inactive} onChange={() => onChange(option)} />{text}
      </label>;
    })}
  </div>;
}

export function AppCatalogSection({ actions, onChange, readonly }: { actions: CatalogActions; onChange: (actions: CatalogActions) => void; readonly: boolean }) {
  const catalog = useAppCatalog();
  const [query, setQuery] = useState("");
  const results = useAppCatalogSearch(query);
  const searching = query.trim().length >= 2;
  const labels = new Map(catalog.data?.categories.map((category) => [category.id, category.label]));
  const individual = Object.entries(actions).filter(([key]) => key.startsWith("app:"));
  function setAction(key: string, value: CatalogAction | undefined) {
    const remaining = Object.entries(actions).filter(([current]) => current !== key);
    onChange(value ? { ...actions, [key]: value } : Object.fromEntries(remaining));
  }
  return <section aria-label={t("Catálogo de aplicativos")}>
    <CardHeader title={t("Catálogo de aplicativos")} description={t("Bloquear encerra o processo e impede a execução quando o Windows oferece suporte. Bloquear rede mantém o aplicativo sem internet. A regra individual tem prioridade sobre a categoria.")} />
    {catalog.isPending ? <p className="p-4 text-sm" role="status">{t("Carregando catálogo…")}</p> : null}
    {catalog.isError ? <ErrorNotice message={t("Não foi possível carregar o catálogo.")} onRetry={() => void catalog.refetch()} /> : null}
    {catalog.data && !catalog.data.available ? <div className="p-4"><InfoNotice>{t("O catálogo ainda não foi publicado no servidor. Use o inventário ou as regras avançadas.")}</InfoNotice></div> : null}
    {catalog.data?.available ? <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-toolbar px-3 py-2 text-xs text-white">
        <span>{searching ? t("Resultados da busca") : t("Categorias e regras individuais")}</span>
        <input type="search" aria-label={t("Buscar aplicativo")} placeholder={t("Buscar aplicativo (mín. 2 letras)")} maxLength={128}
          className={`max-w-xs ${FIELD_CLASS}`} value={query} onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
      </div>
      {searching ? <>
        {results.isPending ? <p className="p-4 text-sm" role="status">{t("Buscando aplicativos…")}</p> : null}
        {results.isError ? <ErrorNotice message={t("Não foi possível buscar aplicativos.")} onRetry={() => void results.refetch()} /> : null}
        {results.isSuccess && !results.data.length ? <p className="p-4 text-sm text-ink-soft" role="status">{t("Nenhum aplicativo encontrado.")}</p> : null}
        <ul className="divide-y divide-line">{results.data?.map((app) => <li key={app.id} className={rowClass}>
          <div className="min-w-0 break-words"><p className="font-semibold">{app.name}</p>
            <p className="text-xs text-ink-soft">{app.vendor || t("Editor desconhecido")} · {app.category ? labels.get(app.category) ?? app.category : t("Sem categoria")} · {machines(app.observed_endpoints)}{app.blockable ? "" : ` ${t("· Microsoft: não bloqueável")}`}</p>
          </div>
          <Decision name={`app-${app.id}`} label={app.name} value={actions[`app:${app.id}`]} onChange={(value) => setAction(`app:${app.id}`, value)} disabled={!app.blockable} readonly={readonly} />
        </li>)}</ul>
      </> : <>
        {individual.length ? <ul aria-label={t("Regras individuais")} className="divide-y divide-line border-b border-line">{individual.map(([key, action]) => {
          const id = key.slice(4);
          return <li key={key} className={rowClass}>
            <span className="min-w-0 flex-1 break-all font-semibold">{id}</span>
            <span>{actionLabels[action]}</span>
            {!readonly ? <Button size="sm" aria-label={`${t("Remover regra de")} ${id}`} onClick={() => setAction(key, undefined)}>{t("Remover")}</Button> : null}
          </li>;
        })}</ul> : null}
        <ul aria-label={t("Categorias")} className="divide-y divide-line">{catalog.data.categories.map((category) => <li key={category.id} className={rowClass}>
          <div><p className="font-semibold">{category.label}</p><p className="text-xs text-ink-soft">{formatNumber(category.apps)} {t("apps · vistos em")} {machines(category.observed_endpoints)}</p></div>
          <Decision name={`category-${category.id}`} label={category.label} value={actions[`category:${category.id}`]} onChange={(value) => setAction(`category:${category.id}`, value)} readonly={readonly} />
        </li>)}</ul>
        {!catalog.data.categories.length ? <p className="p-4 text-sm text-ink-soft">{t("Sem categorias disponíveis. Busque pelo nome do aplicativo.")}</p> : null}
      </>}
      <p className="border-t border-line px-4 py-2 text-xs text-ink-muted">{catalog.data.attribution}</p>
    </> : null}
  </section>;
}
