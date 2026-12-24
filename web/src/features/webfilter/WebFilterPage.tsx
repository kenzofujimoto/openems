import { useLocale } from "@/lib/locale";
import { t } from "@/lib/messages";
import { useState } from "react";
import { z } from "zod";
import { ErrorNotice } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { CardHeader } from "@/components/ui/Card";
import { PolicyTabs } from "@/components/ui/PolicyTabs";
import { WebActionSelector, type CategoryActions } from "@/components/ui/WebActionSelector";
import { formatDateTime, formatNumber } from "@/lib/format";
import { useCategories } from "@/lib/queries";
import type { Category } from "@/lib/schemas";
import type { Profile } from "@/lib/management";
import { migrateDomainRules, withDomainRules } from "@/lib/domainRules";
import { DomainRulesTable } from "./DomainRulesTable";
import { FIELD_CLASS, Field, lines, PolicyForm, PolicyWorkspace, record, strings, TextArea } from "@/features/policies/PolicyWorkspace";

function byGroup(categories: Category[]): [string, Category[]][] {
  const groups = new Map<string, Category[]>();
  for (const category of categories) groups.set(category.group, [...(groups.get(category.group) ?? []), category]);
  return [...groups.entries()];
}

const weekdays = () => [["mon", t("Segunda")], ["tue", t("Terça")], ["wed", t("Quarta")], ["thu", t("Quinta")], ["fri", t("Sexta")], ["sat", t("Sábado")], ["sun", t("Domingo")]] as const;
const ENGINES = [["google", "Google"], ["bing", "Bing"], ["youtube", "YouTube"], ["duckduckgo", "DuckDuckGo"]] as const;
interface Window { days: string[]; from: string; to: string; blocked: string[]; category_actions?: CategoryActions }
function categoryActions(settings: Record<string, unknown>): CategoryActions {
  const actions: CategoryActions = Object.fromEntries(strings(settings.blocked_categories).map((id) => [id, "block"]));
  for (const [id, action] of Object.entries(record(settings.category_actions))) if (action === "allow" || action === "block" || action === "monitor") actions[id] = action;
  return actions;
}
function validDomains(rules: string[]) {
  for (const rule of rules) {
    const host = rule.replace(/^\*\./, "");
    let normalized = "";
    try { normalized = new URL(`http://${host}`).hostname; } catch { /* Validation below reports the same useful error for every malformed rule. */ }
    if (/[\s/:@?#%\\*]/.test(host) || host.endsWith(".") || !z.hostname().safeParse(normalized).success || z.ipv4().safeParse(host).success || !host.includes(".")) throw new Error(t("Informe um domínio válido, como example.com ou *.example.com, sem URL ou caminho."));
  }
  return rules;
}

function WebEditor({ profile, vdom, readonly }: { profile: Profile | undefined; vdom: string; readonly: boolean }) {
  const categories = useCategories();
  const published = categories.data?.categories ?? [];
  const settings = record(profile?.body.web_filter);
  const safe = record(settings.safe_search);
  const [publishedRows] = useState(() => migrateDomainRules(settings));
  const [domainRows, setDomainRows] = useState(publishedRows);
  const [publishedActions] = useState(() => categoryActions(settings));
  const [actions, setActions] = useState(publishedActions);
  const [monitorAll, setMonitorAll] = useState(settings.monitor_all === true);
  const [publishedEngines] = useState(() => strings(safe.engines));
  const [engines, setEngines] = useState(publishedEngines);
  const [youtube, setYoutube] = useState(typeof safe.youtube === "string" ? safe.youtube : "strict");
  const [timezone, setTimezone] = useState(typeof settings.timezone === "string" ? settings.timezone : "America/Sao_Paulo");
  const [publishedWindows] = useState<Window[]>(() => {
    if (!Array.isArray(settings.scheduled)) return [];
    return settings.scheduled.map((value) => {
      const window = record(value);
      const actions = categoryActions(window);
      return {
        days: strings(window.days),
        from: String(window.from ?? "08:00"),
        to: String(window.to ?? "18:00"),
        blocked: strings(window.blocked),
        ...(Object.keys(actions).length ? { category_actions: actions } : {}),
      };
    });
  });
  const [windows, setWindows] = useState(publishedWindows);
  const toggle = (values: string[], value: string) => values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
  const updateWindow = (index: number, patch: Partial<Window>) => setWindows((values) => values.map((window, at) => at === index ? { ...window, ...patch } : window));
  return <PolicyForm profile={profile} vdom={vdom} section="web_filter" readonly={readonly} build={() => {
    // Preserve each untouched section verbatim, including legacy category lists and schedules.
    const next = domainRows === publishedRows ? { ...settings } : withDomainRules(settings, domainRows);
    if (actions !== publishedActions) {
      delete next.blocked_categories;
      next.category_actions = actions;
    }
    if (monitorAll !== (settings.monitor_all === true)) {
      if (monitorAll) next.monitor_all = true; else delete next.monitor_all;
    }
    if (engines !== publishedEngines || youtube !== (safe.youtube ?? "strict")) {
      if (engines.length) next.safe_search = { ...safe, engines, youtube }; else delete next.safe_search;
    }
    if (windows === publishedWindows && timezone === (settings.timezone ?? "America/Sao_Paulo")) return next;
    if (windows.length) {
      try { new Intl.DateTimeFormat("pt-BR", { timeZone: timezone }).format(); } catch { throw new Error(t("Informe um fuso horário IANA válido.")); }
      next.timezone = timezone;
      next.scheduled = windows.map((window) => {
        if (!window.days.length || !/^\d\d:\d\d$/.test(window.from) || window.from >= window.to) throw new Error(t("Cada horário precisa de dias e de início anterior ao fim. Divida períodos que atravessam a meia-noite."));
        return { ...window, blocked: validDomains(window.blocked) };
      });
    } else { delete next.scheduled; delete next.timezone; }
    return next;
  }}>
    <PolicyTabs labels={[t("Domínios"), t("Categorias"), "SafeSearch", t("Horários")]}>
      <DomainRulesTable rows={domainRows} publishedRows={publishedRows} onChange={setDomainRows} readonly={readonly} />
      <fieldset disabled={readonly}>
        {categories.isError ? <ErrorNotice message={t("Não foi possível carregar as categorias.")} onRetry={() => void categories.refetch()} /> : null}
        {categories.isPending ? <p role="status" className="p-4 text-sm text-ink-muted">{t("Carregando categorias…")}</p> : null}
        <CardHeader
          title={t("Categorias de sites")}
          description={categories.data?.version ? `${t("Listas publicadas em")} ${formatDateTime(categories.data.version)}` : t("Listas abertas, atualizadas uma vez por dia")}
        />
        <div className="space-y-4 p-4">
          {categories.data?.health && categories.data.health.status !== "current" ? <p role="note" className="rounded-lg bg-warning-soft p-3 text-sm text-warning">{categories.data.health.status === "stale" ? t("As listas de categorias estão desatualizadas. Confira a publicação antes de aplicar novas regras.") : t("A classificação por categoria está indisponível ou vazia. Confira a publicação das listas antes de aplicar novas regras.")}</p> : null}
          {categories.isSuccess && published.length === 0 ? (
            <p className="py-4 text-center text-sm text-ink-muted">{t("Nenhuma categoria publicada no servidor.")}</p>
          ) : null}
          {byGroup(published).map(([group, items]) => (
            <section key={group}>
              <h3 className="text-xs font-medium tracking-wide text-ink-muted uppercase">{group}</h3>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {items.map((category) => (
                  <li key={category.id} aria-label={category.label}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <div className="flex items-center justify-between gap-2"><span className="text-ink">{category.label}</span><span className="text-xs text-ink-muted">{formatNumber(category.count)} {t("domínios")}</span></div>
                    <WebActionSelector label={category.label} value={actions[category.id] ?? (monitorAll ? "monitor" : "allow")} onChange={(action) => setActions((current) => ({ ...current, [category.id]: action }))} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-sm text-ink-soft">{t("Permitir não registra navegação. Bloquear registra a tentativa. Monitorar permite e registra o domínio observado. Se houver várias categorias, Bloquear prevalece sobre Monitorar e Permitir. A exceção por domínio tem prioridade.")}</p>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={monitorAll} onChange={(event) => setMonitorAll(event.target.checked)} />{t("Monitorar todos os domínios observados pelo DNS")}</label>
          <p className="text-xs text-ink-muted">{t("O registro DNS não representa todas as páginas visitadas: inclui consultas de aplicativos e pré-carregamento, e não contém URLs completas nem identifica a pessoa. A coleta depende da capacidade do agente; cache e conexões existentes reduzem a visibilidade.")}</p>
          {Object.keys(actions).some((id) => !published.some((category) => category.id === id)) && categories.isSuccess ? <p className="text-sm text-warning">{t("Há ações para categorias não publicadas. As regras foram preservadas; confira a disponibilidade das listas antes de publicar.")}</p> : null}
          {categories.data?.attribution ? <p className="text-xs text-ink-muted">{categories.data.attribution}</p> : null}
        </div>
      </fieldset>
      <fieldset disabled={readonly}>
        <CardHeader title="SafeSearch" description={t("Força o modo seguro nos mecanismos selecionados.")} />
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap gap-5">
            {ENGINES.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={engines.includes(key)} onChange={() => setEngines(toggle(engines, key))} />
                {label}
              </label>
            ))}
          </div>
          <label className="block max-w-sm text-sm">
            {t("Restrição do YouTube")}
            <select className={`mt-1 ${FIELD_CLASS}`} value={youtube} onChange={(event) => setYoutube(event.target.value)}>
              <option value="strict">{t("Estrita")}</option>
              <option value="moderate">{t("Moderada")}</option>
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset disabled={readonly}>
        <CardHeader title={t("Horários")} description={t("As regras dos períodos ativos se somam aos bloqueios permanentes.")} />
        <div className="space-y-4 p-4">
          <div className="max-w-sm">
            <Field label={t("Fuso horário")} value={timezone} onChange={setTimezone} />
          </div>
          {windows.map((window, index) => (
            <div key={index} className="space-y-3 rounded-sm border border-line p-4">
              <div className="flex flex-wrap gap-3">
                {weekdays().map(([day, label]) => (
                  <label key={day} className="flex items-center gap-1 text-sm">
                    <input
                      type="checkbox"
                      aria-label={`${label} ${index + 1}`}
                      checked={window.days.includes(day)}
                      onChange={() => updateWindow(index, { days: toggle(window.days, day) })}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field type="time" label={`${t("Início")} ${index + 1}`} value={window.from} onChange={(from) => updateWindow(index, { from })} />
                <Field type="time" label={`${t("Fim")} ${index + 1}`} value={window.to} onChange={(to) => updateWindow(index, { to })} />
              </div>
              <TextArea
                label={`${t("Domínios no horário")} ${index + 1}`}
                value={window.blocked.join("\n")}
                onChange={(value) => updateWindow(index, { blocked: lines(value) })}
              />
              <div className="divide-y divide-line">
                {published.map((category) => (
                  <div key={category.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="text-sm">{category.label}</span>
                    <WebActionSelector
                      label={`${category.label} ${t("no horário")} ${index + 1}`}
                      value={window.category_actions?.[category.id] ?? actions[category.id] ?? (monitorAll ? "monitor" : "allow")}
                      onChange={(action) => updateWindow(index, { category_actions: { ...window.category_actions, [category.id]: action } })}
                    />
                  </div>
                ))}
              </div>
              <Button onClick={() => setWindows((values) => values.filter((_, at) => at !== index))}>{t("Remover horário")} {index + 1}</Button>
            </div>
          ))}
          <Button onClick={() => setWindows((values) => [...values, {
            days: ["mon", "tue", "wed", "thu", "fri"], from: "08:00", to: "18:00", blocked: [],
          }])}>{t("Adicionar horário")}</Button>
        </div>
      </fieldset>
    </PolicyTabs>
  </PolicyForm>;
}

export function WebFilterPage() {
  useLocale();
  return <PolicyWorkspace title={t("Filtro web")} description={t("Bloqueio por domínio, categoria e horário, com lista de permitidos e SafeSearch.")}>{(props) => <WebEditor {...props} />}</PolicyWorkspace>; }
