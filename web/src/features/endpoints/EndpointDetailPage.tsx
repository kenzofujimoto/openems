import { useLocale } from "@/lib/locale";
import { t } from "@/lib/messages";
import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ErrorNotice, InfoNotice, PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FIELD_CLASS } from "@/features/locations/LocationDialog";
import { apiFailureMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { downloadCsv, moveEndpointRule, useProfiles, useSaveAssignmentRule, type Profile } from "@/lib/management";
import { useEndpointEvents, useEndpoints, useIsAdmin } from "@/lib/queries";
import type { Endpoint, EventKind } from "@/lib/schemas";
import { EndpointInventory } from "./EndpointInventory";
import { EndpointSummary } from "./EndpointSummary";

const TABS = ["Resumo", "Política", "Logs", "Inventário"] as const;
type Tab = (typeof TABS)[number];

const KIND_LABEL: Record<EventKind, string> = {
  get web_block() { return t("Site bloqueado"); }, get web_monitor() { return t("Site monitorado"); }, get app_block() { return t("App bloqueado"); },
  get app_network_block() { return t("Rede de app bloqueada"); }, get app_control_applied() { return t("Política de execução aplicada"); },
  get app_network_policy() { return t("Política de rede aplicada"); }, get usb_block() { return t("USB bloqueado"); }, get usb_read_only() { return t("USB somente leitura"); },
  get tamper() { return t("Proteção do agente"); }, get policy_error() { return t("Erro de política"); },
};
const FILTERS = { get all() { return t("Todos"); }, web: "Web", get apps() { return t("Aplicativos"); }, usb: "USB", get protection() { return t("Proteção"); } } as const;
type Filter = keyof typeof FILTERS;
function matches(filter: Filter, kind: EventKind) {
  if (filter === "all") return true;
  if (filter === "web") return kind.startsWith("web_");
  if (filter === "apps") return kind.startsWith("app_");
  if (filter === "usb") return kind.startsWith("usb_");
  return kind === "tamper" || kind === "policy_error";
}
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

function PolicyTab({ endpoint, profile, profiles, readOnly }: { endpoint: Endpoint; profile: Profile | undefined; profiles: Profile[]; readOnly: boolean }) {
  const save = useSaveAssignmentRule();
  const isAdmin = useIsAdmin();
  const others = profiles.map((item) => item.vdom).filter((vdom) => vdom !== endpoint.effective_vdom);
  const [target, setTarget] = useState(others[0] ?? "");
  const canMove = !readOnly && !save.isPending && others.includes(target);
  const body = record(profile?.body);
  const web = record(body.web_filter);
  const domainRules = list(web.domain_rules).map(record);
  const blocked = domainRules.filter((rule) => rule.action === "block").length + list(web.blocked).length;
  const allowed = domainRules.filter((rule) => rule.action === "allow").length + list(web.allowed).length;
  const categories = new Set([...list(web.blocked_categories).map(String),
    ...Object.entries(record(web.category_actions)).filter(([, action]) => action === "block").map(([id]) => id)]).size;
  const catalog = Object.keys(record(record(body.app_catalog).actions)).length;
  const manual = list(record(body.app_control).execution_rules).map(record).filter((rule) => !String(rule.id).startsWith("catalog-")).length;
  const usb = record(body.usb_control);
  const hostname = endpoint.hostname;
  return <div className="space-y-5">
    {profile ? <ul className="space-y-2 text-sm text-ink">
      <li>{t("Grupo")} <strong>{profile.vdom}</strong> {t("· versão v")}{profile.version}</li>
      <li>{t("Filtro web:")} {plural(blocked, t("domínio bloqueado"), t("domínios bloqueados"))} · {plural(allowed, t("permitido"), t("permitidos"))}</li>
      <li>{t("Categorias web bloqueadas:")} {categories}</li>
      <li>{t("Catálogo de aplicativos:")} {plural(catalog, t("decisão"), t("decisões"))}</li>
      <li>{t("Regras de execução manuais:")} {manual}</li>
      <li>USB: {usb.default_action === "block" ? t("bloquear por padrão") : t("liberado por padrão")} · {plural(list(usb.rules).length, t("regra"), t("regras"))}</li>
    </ul> : !readOnly ? <InfoNotice>{t("O grupo")} {endpoint.effective_vdom} {t("ainda não tem política publicada: a máquina fica liberada.")}</InfoNotice> : null}
    {isAdmin && hostname ? <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault();
      if (canMove) save.mutate(moveEndpointRule(hostname, target));
    }}>
      <label className="block text-sm text-ink-soft">{t("Mover para o grupo")}<select disabled={readOnly || save.isPending} className={`mt-1 ${FIELD_CLASS}`} value={target} onChange={(event) => setTarget(event.target.value)}>
        {!others.includes(target) ? <option value={target} disabled>{t("Escolha um grupo")}</option> : null}
        {others.map((vdom) => <option key={vdom} value={vdom}>{vdom}</option>)}
      </select></label>
      <Button type="submit" disabled={!canMove}>{t("Mover máquina")}</Button>
      {save.isSuccess ? <p role="status" className="text-sm text-rsm-green">{t("Regra de atribuição criada:")} {hostname} → {target}.</p> : null}
      {save.isError ? <p role="alert" className="text-sm text-danger">{t("Não foi possível criar a regra de atribuição.")}</p> : null}
    </form> : null}
  </div>;
}

function LogsTab({ devid }: { devid: string }) {
  const events = useEndpointEvents(devid);
  const [filter, setFilter] = useState<Filter>("all");
  const rows = (events.data ?? []).filter((event) => matches(filter, event.kind));
  return <div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <label className="block text-sm text-ink-soft">{t("Tipo de evento")}<select className={`mt-1 ${FIELD_CLASS}`} value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
        {Object.entries(FILTERS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <Button disabled={!rows.length} onClick={() => downloadCsv(`logs-${devid}.csv`, [["horario", "tipo", "detalhe", "motivo"],
        ...rows.map((event) => [event.at, event.kind, event.detail, event.category_label ?? event.reason ?? ""])])}>{t("Exportar CSV")}</Button>
    </div>
    <p className="text-xs text-ink-muted">{t("Registros desta máquina dentro da retenção configurada. Cada consulta fica registrada na auditoria.")}</p>
    {events.isPending ? <p role="status">{t("Carregando logs…")}</p> : null}
    {events.isError ? <ErrorNotice message={t("Não foi possível carregar os logs.")} onRetry={() => void events.refetch()} /> : null}
    {events.isSuccess ? <div className="overflow-x-auto"><table aria-label={t("Logs da máquina")} className="w-full text-left text-sm">
      <thead><tr className="border-b border-line text-ink-muted"><th className="py-2 pr-4 font-medium">{t("Horário")}</th><th className="py-2 pr-4 font-medium">{t("Tipo")}</th><th className="py-2 pr-4 font-medium">{t("Detalhe")}</th><th className="py-2 font-medium">{t("Motivo")}</th></tr></thead>
      <tbody>{rows.map((event) => <tr key={event.id} className="border-b border-line">
        <td className="py-2 pr-4 whitespace-nowrap">{formatDateTime(event.at)}</td><td className="py-2 pr-4">{KIND_LABEL[event.kind]}</td>
        <td className="py-2 pr-4 break-all">{event.detail}</td><td className="py-2">{event.category_label ?? event.reason ?? "—"}</td>
      </tr>)}</tbody>
    </table>{!rows.length ? <p className="py-4 text-sm text-ink-soft">{t("Nenhum registro para este filtro.")}</p> : null}</div> : null}
  </div>;
}

export function EndpointDetailPage() {
  useLocale();
  const { devid } = useParams({ from: "/endpoints/$devid" });
  const endpoints = useEndpoints();
  const profiles = useProfiles();
  const [tab, setTab] = useState<Tab>("Resumo");
  const endpoint = endpoints.data?.find((item) => item.devid === devid);
  if (endpoints.isPending) return <p role="status">{t("Carregando máquina…")}</p>;
  const loadError = endpoints.isError ? <ErrorNotice
    message={`${apiFailureMessage(endpoints.error)} ${endpoint ? t("Os dados do dispositivo podem estar desatualizados.") : t("Não foi possível consultar o dispositivo.")}`}
    onRetry={() => void endpoints.refetch()} /> : null;
  if (!endpoint && loadError) return loadError;
  if (!endpoint) return <div className="space-y-4"><PageHeader title={t("Máquina não encontrada")} /><Link to="/endpoints" className="text-rsm-blue">{t("Voltar aos endpoints")}</Link></div>;
  const profile = profiles.data?.find((item) => item.vdom === endpoint.effective_vdom);
  return <div className="space-y-6">
    {loadError}
    <PageHeader title={endpoint.hostname || endpoint.devid} description={`${endpoint.devid} ${t("· grupo")} ${endpoint.effective_vdom}`} actions={<Link to="/endpoints" className="text-sm text-rsm-blue">{t("Voltar aos endpoints")}</Link>} />
    <div role="tablist" aria-label={t("Ficha da máquina")} className="flex flex-wrap gap-2 border-b border-line">
      {TABS.map((name) => <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)}
        className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === name ? "border-rsm-blue text-rsm-blue" : "border-transparent text-ink-soft"}`}>{name === "Logs" ? name : t(name)}</button>)}
    </div>
    <Card role="tabpanel" aria-label={tab === "Logs" ? tab : t(tab)} className="p-5">
      {tab === "Resumo" ? <EndpointSummary endpoint={endpoint} /> : null}
      {tab === "Política" ? <div className="space-y-3">
        {profiles.isPending ? <p role="status">{t("Carregando perfis…")}</p> : null}
        {profiles.isError ? <ErrorNotice message={`${apiFailureMessage(profiles.error)} ${t("Não foi possível atualizar os perfis.")}`} onRetry={() => void profiles.refetch()} /> : null}
        {profiles.data ? <PolicyTab endpoint={endpoint} profile={profile} profiles={profiles.data} readOnly={endpoints.isError || profiles.isError} /> : null}
      </div> : null}
      {tab === "Logs" ? <LogsTab devid={endpoint.devid} /> : null}
      {tab === "Inventário" ? <EndpointInventory devid={endpoint.devid} /> : null}
    </Card>
  </div>;
}
