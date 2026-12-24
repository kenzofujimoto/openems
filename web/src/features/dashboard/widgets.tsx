import { getLocale } from "@/lib/locale";
import { t } from "@/lib/messages";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { AppWindow, Eye, Globe, ShieldAlert, TriangleAlert, Usb } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { osFamily, type Platform } from "@/features/endpoints/directory";
import { cn } from "@/lib/cn";
import { formatNumber, relativeTime } from "@/lib/format";
import type { Endpoint, EventKind, FleetEvent, Overview } from "@/lib/schemas";
import type { FleetSummary } from "@/lib/status";

const SERIES = [
  { key: "web", label: "Web", color: "var(--color-rsm-blue)", dot: "bg-rsm-blue" },
  { key: "apps", get label() { return t("Aplicativos"); }, color: "var(--color-tile)", dot: "bg-tile" },
  { key: "usb", label: "USB", color: "var(--color-warning)", dot: "bg-warning" },
] as const;

function shortDay(date: string): string {
  return new Intl.DateTimeFormat(getLocale(), { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(date));
}

export function BlocksChart({ overview }: { overview: Overview }) {
  const data = overview.blocks_by_day.map((day) => ({ ...day, label: shortDay(day.date) }));
  const [hidden, setHidden] = useState<string[]>([]);
  const visible = SERIES.filter(({ key }) => !hidden.includes(key));
  return (
    <Card className="col-span-full flex flex-col xl:col-span-2">
      <CardHeader title={t("Bloqueios por dia")} description={t("Últimos 7 dias")}
        action={<div role="group" aria-label={t("Séries exibidas")} className="flex gap-2 text-xs text-ink-soft">
          {SERIES.map(({ key, label, dot }) => (
            <button type="button" key={key} aria-pressed={!hidden.includes(key)}
              disabled={visible.length === 1 && visible[0]?.key === key}
              onClick={() => setHidden(hidden.includes(key) ? hidden.filter((id) => id !== key) : [...hidden, key])}
              className="flex items-center gap-1.5 rounded-sm p-1 hover:bg-canvas aria-[pressed=false]:line-through">
              <span aria-hidden="true" className={cn("size-2.5 rounded-sm", hidden.includes(key) ? "border border-control" : dot)} />
              {label}
            </button>
          ))}
        </div>}
      />
      {!data.length ? <p className="p-4 text-sm text-ink-muted">{t("Sem dados de bloqueio neste período.")}</p> : (
        <div className="h-60 min-h-60 flex-1 px-2 py-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barCategoryGap="32%">
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 12 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={42} tick={{ fill: "var(--color-ink-muted)", fontSize: 12 }} />
              <Tooltip cursor={{ fill: "var(--color-canvas)" }} content={({ active, payload, label }) =>
                active && payload?.length ? <div className="rounded-sm border border-line bg-surface p-2 text-xs text-ink shadow-sm">
                  <strong>{label}</strong>
                  {payload.map((item) => <p key={String(item.dataKey)}>{item.name} · {formatNumber(Number(item.value))}</p>)}
                </div> : null}
              />
              {visible.map((series) => (
                <Bar key={series.key} dataKey={series.key} name={series.label} stackId="blocks" fill={series.color}
                  maxBarSize={54} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

const EVENT_STYLE: Record<EventKind, { icon: LucideIcon; label: string; tone: string }> = {
  web_block: { icon: Globe, get label() { return t("Site bloqueado"); }, tone: "bg-rsm-blue-soft text-rsm-blue-dark" },
  web_monitor: { icon: Eye, get label() { return t("Domínio monitorado"); }, tone: "bg-rsm-blue-soft text-rsm-blue-dark" },
  app_block: { icon: AppWindow, get label() { return t("Aplicativo bloqueado"); }, tone: "bg-canvas text-ink-soft" },
  app_network_block: { icon: AppWindow, get label() { return t("Conexão do aplicativo bloqueada"); }, tone: "bg-rsm-blue-soft text-rsm-blue-dark" },
  app_control_applied: { icon: AppWindow, get label() { return t("Política de aplicativos aplicada"); }, tone: "bg-rsm-green-soft text-rsm-green" },
  app_network_policy: { icon: AppWindow, get label() { return t("Regra de rede aplicada"); }, tone: "bg-rsm-green-soft text-rsm-green" },
  usb_block: { icon: Usb, get label() { return t("USB bloqueado"); }, tone: "bg-rsm-green-soft text-rsm-green" },
  usb_read_only: { icon: Usb, get label() { return t("USB em somente leitura"); }, tone: "bg-warning-soft text-warning" },
  tamper: { icon: ShieldAlert, get label() { return t("Tentativa de adulteração"); }, tone: "bg-warning-soft text-warning" },
  policy_error: { icon: TriangleAlert, get label() { return t("Erro de política"); }, tone: "bg-danger-soft text-danger" },
};

// Agents send fixed English details; the panel names known tamper kinds in Portuguese.
const TAMPER_DETAIL: Record<string, string> = {
  get dns_rule_restored() { return t("Regra de DNS do agente recriada"); },
  get wfp_restored() { return t("Filtros de rede antiburla recriados"); },
  get browser_policy_restored() { return t("Políticas de DNS do navegador reaplicadas"); },
  get hosts_restored() { return t("Bloco gerenciado do hosts regravado"); },
  get service_config_restored() { return t("Início, recuperação ou permissões do serviço restaurados"); },
  get watchdog_restored() { return t("Tarefa agendada do watchdog recriada"); },
  get service_started_by_watchdog() { return t("Serviço parado foi iniciado pelo watchdog"); },
  get unexpected_exit() { return t("O agente terminou sem parada normal"); },
  get uninstall_code_rejected() { return t("Código de desinstalação recusado"); },
  get uninstall_without_secret() { return t("Agente removido sem segredo de desinstalação"); },
};

export function eventDetail(event: FleetEvent): string {
  const tamper = event.kind === "tamper" && event.reason ? TAMPER_DETAIL[event.reason] : undefined;
  if (tamper) return tamper;
  const count = event.count !== undefined && event.count > 1 ? `${formatNumber(event.count)}×` : null;
  return [event.detail, event.category_label, count].filter(Boolean).join(" · ");
}

export function RecentEvents({ events, wide = false, retentionDays }: { events: FleetEvent[]; wide?: boolean; retentionDays?: number }) {
  return (
    <Card className={cn("col-span-full", !wide && "xl:col-span-1")}>
      <CardHeader title={t("Eventos recentes")} action={<Link to="/events" className="text-xs font-semibold text-rsm-blue-dark hover:underline">{t("Ver todos")}</Link>} />
      <ul className="mt-2 max-h-52 divide-y divide-line overflow-y-auto px-4">
        {events.length === 0 ? <li className="py-6 text-center text-sm text-ink-muted">{t("Nenhum evento recente.")}</li> : null}
        {events.map((event) => {
          const style = EVENT_STYLE[event.kind];
          return (
            <li key={event.id}>
              <Link to="/endpoints/$devid" params={{ devid: event.devid }} className="flex items-start gap-2 py-2 hover:bg-canvas focus-visible:-outline-offset-2">
                <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-sm", style.tone)}>
                  <style.icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-ink">{style.label}</p>
                  <p title={eventDetail(event)} className="truncate text-xs text-ink-soft">{eventDetail(event)}</p>
                  <p className="truncate text-xs text-ink-muted">{event.devid} · {relativeTime(event.at)}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {retentionDays !== undefined ? (
        <p className="border-t border-line px-4 py-2.5 text-xs text-ink-muted">
          {t("O registro de bloqueios é dado pessoal de quem usa cada máquina e fica guardado por")} {retentionDays} {t("dias.")}
        </p>
      ) : null}
    </Card>
  );
}

export function PolicyStatusCard({ summary, unsupported }: { summary: FleetSummary; unsupported: number }) {
  const rows = [
    { key: "applied", label: t("Aplicada"), value: summary.applied, color: "fill-rsm-green" },
    { key: "pending", label: t("Pendente"), value: summary.pending, color: "fill-warning" },
    { key: "error", label: t("Erro"), value: summary.error, color: "fill-danger" },
    { key: "offline", label: "Offline", value: summary.offline, color: "fill-tile" },
    { key: "unsupported", label: t("Incompatível"), value: unsupported, color: "fill-warning" },
  ];
  return (
    <Card>
      <CardHeader title={t("Estado dos dispositivos")} />
      <ul className="px-3 py-2">
        {rows.map((row) => (
          <li key={row.key}>
            <Link to="/endpoints" search={{ status: row.key }}
              className="grid grid-cols-[82px_1fr_36px] items-center gap-2 px-1 py-1.5 text-[13px] hover:bg-rsm-blue-soft">
              <span className="text-ink-soft">{row.label}</span>
              <svg aria-hidden="true" className="h-2 w-full rounded-sm bg-canvas" viewBox="0 0 100 1" preserveAspectRatio="none">
                <rect width={100 * row.value / (summary.total || 1)} height="1" className={row.color} />
              </svg>
              <span className="text-right font-semibold tabular-nums">{formatNumber(row.value)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function TopDomainsCard({ overview }: { overview: Overview }) {
  const total = overview.top_domains.reduce((sum, item) => sum + item.count, 0) || 1;
  return (
    <Card>
      <CardHeader title={t("Domínios mais bloqueados")} />
      {!overview.top_domains.length ? <p className="p-4 text-sm text-ink-muted">{t("Nenhum domínio bloqueado nos últimos 7 dias.")}</p> : null}
      <ol className="divide-y divide-line px-4 py-2" aria-label={t("Participação entre os domínios listados nos últimos 7 dias")}>
        {overview.top_domains.map((item, index) => (
          <li key={item.domain} className="flex items-center gap-2 py-1.5 text-[13px] tabular-nums">
            <span className="w-4 text-xs text-ink-muted">{index + 1}</span>
            <span data-domain title={item.domain} className="min-w-0 flex-1 truncate">{item.domain}</span>
            <span className="font-semibold">{formatNumber(item.count)}</span>
            <span className="w-10 text-right text-ink-muted">{Math.round((item.count / total) * 100)}%</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

const OS_COLOR: Record<Platform, string> = {
  Windows: "text-rsm-blue", macOS: "text-tile", Linux: "text-warning", Outros: "text-ink-muted",
};

export function OsBreakdownCard({ endpoints }: { endpoints: Endpoint[] }) {
  const counts = new Map<Platform, number>();
  for (const endpoint of endpoints) {
    const family = osFamily(endpoint.os);
    counts.set(family, (counts.get(family) ?? 0) + 1);
  }
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return (
    <Card>
      <CardHeader title={t("Sistemas operacionais")} />
      {rows.length ? <div className="flex flex-wrap items-center justify-center gap-4 p-4">
        <div className="relative size-28" aria-hidden="true">
          <svg className="size-full -rotate-90" viewBox="0 0 100 100" fill="none">
            {rows.map(([name, count], index) => {
              const start = rows.slice(0, index).reduce((sum, [, value]) => sum + value, 0);
              return <circle key={name} cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="13" className={OS_COLOR[name]}
                pathLength="100" strokeDasharray={`${100 * count / endpoints.length} 100`} strokeDashoffset={-100 * start / endpoints.length} />;
            })}
          </svg>
          <span className="absolute inset-0 grid place-items-center text-xl font-semibold tabular-nums">{formatNumber(endpoints.length)}</span>
        </div>
        <ul className="min-w-32 flex-1">
          {rows.map(([name, count]) => (
            <li key={name}>
              <Link to="/endpoints" search={{ platform: name }} className="flex items-center gap-2 px-1 py-2 text-[13px] hover:bg-rsm-blue-soft">
                <span aria-hidden="true" className={cn("size-2.5 rounded-sm bg-current", OS_COLOR[name])} />
                <span className="flex-1 text-ink-soft">{name === "Outros" ? t("Outros") : name}</span>
                <span className="font-semibold tabular-nums">{formatNumber(count)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div> : <p className="p-4 text-sm text-ink-muted">{t("Nenhum dispositivo cadastrado.")}</p>}
    </Card>
  );
}
