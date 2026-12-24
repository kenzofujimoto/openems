import { useLocale } from "@/lib/locale";
import { t } from "@/lib/messages";
import { Link } from "@tanstack/react-router";
import { CircleCheck, Monitor, ShieldBan, ShieldCheck, TriangleAlert } from "lucide-react";
import { KpiCard } from "@/components/KpiCard";
import { ErrorNotice, InfoNotice, PageHeader } from "@/components/PageHeader";
import { formatDelta, formatNumber, relativeTime } from "@/lib/format";
import { useEndpoints, useEvents, useOverview } from "@/lib/queries";
import { summarize } from "@/lib/status";
import { BlocksChart, OsBreakdownCard, PolicyStatusCard, RecentEvents, TopDomainsCard } from "./widgets";

export function DashboardPage() {
  useLocale();
  const endpoints = useEndpoints();
  const overview = useOverview();
  const events = useEvents();
  const summary = summarize(endpoints.data ?? []);
  const previous = overview.data?.previous_period;
  const blocks = overview.data?.blocks_by_day.reduce((sum, day) => sum + day.web + day.apps + day.usb, 0);
  const appliedPercent = summary.total ? Math.round((summary.applied / summary.total) * 100) : 0;

  return (
    <div className="space-y-3">
      <PageHeader title={t("Visão geral")} description={endpoints.dataUpdatedAt ? (
        <span className="inline-flex items-center gap-1.5">
          <CircleCheck aria-hidden="true" className="size-3.5 text-rsm-green" />
          {t("Atualizado")} {relativeTime(new Date(endpoints.dataUpdatedAt).toISOString())}
        </span>
      ) : undefined}
        actions={<Link to="/endpoints" className="rounded-sm border border-control bg-surface px-3 py-1.5 text-sm font-medium hover:bg-rsm-blue-soft">
          {t("Ver dispositivos")}{endpoints.data ? ` (${formatNumber(summary.total)})` : ""}
        </Link>}
      />

      {endpoints.isError ? <ErrorNotice message={t("Não foi possível carregar os endpoints.")} onRetry={() => void endpoints.refetch()} /> : null}
      {endpoints.isPending || overview.isPending ? <p role="status" className="text-sm text-ink-muted">{t("Carregando indicadores…")}</p> : null}
      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <KpiCard label={t("Dispositivos online")} value={endpoints.data ? formatNumber(summary.online) : "—"} icon={Monitor}
          target={{ to: "/endpoints", search: { status: "online" } }} positive
          delta={endpoints.data && previous?.online !== undefined ? formatDelta(summary.online, previous.online) : undefined} caption={t("vs. semana passada")} />
        <KpiCard label={t("Política aplicada")} value={summary.total ? `${appliedPercent}%` : "—"} icon={ShieldCheck}
          target={{ to: "/endpoints", search: { status: "applied" } }} positive
          delta={endpoints.data && previous?.applied !== undefined ? formatDelta(summary.applied, previous.applied) : undefined} caption={t("vs. semana passada")} />
        <KpiCard label={t("Bloqueios (7 dias)")} value={blocks === undefined ? "—" : formatNumber(blocks)} icon={ShieldBan}
          target={{ to: "/events" }} delta={previous && blocks !== undefined ? formatDelta(blocks, previous.blocks) : undefined} caption={t("vs. semana passada")} />
        <KpiCard label={t("Erros de aplicação")} value={endpoints.data ? formatNumber(summary.error) : "—"} icon={TriangleAlert}
          target={{ to: "/endpoints", search: { status: "error" } }}
          delta={endpoints.data && previous?.errors !== undefined ? formatDelta(summary.error, previous.errors) : undefined} caption={t("vs. semana passada")} invertTone />
      </div>

      {overview.isError ? <ErrorNotice message={t("Não foi possível carregar as estatísticas.")} onRetry={() => void overview.refetch()} /> : null}
      {overview.data === null ? (
        <InfoNotice>{t("Estatísticas de bloqueio chegam com o agente nativo. Este servidor ainda não fornece esses indicadores.")}</InfoNotice>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {overview.data ? <BlocksChart overview={overview.data} /> : null}
        {events.isError ? <ErrorNotice message={t("Não foi possível carregar os eventos.")} onRetry={() => void events.refetch()} />
          : events.isPending ? <p role="status">{t("Carregando eventos…")}</p>
          : <RecentEvents events={events.data ?? []} wide={!overview.data} retentionDays={overview.data?.retention_days} />}
        {endpoints.data ? <PolicyStatusCard summary={summary} unsupported={endpoints.data.filter((item) => item.missing_capabilities.length).length} /> : null}
        {overview.data ? <TopDomainsCard overview={overview.data} /> : null}
        {endpoints.data ? <OsBreakdownCard endpoints={endpoints.data} /> : null}
      </div>
    </div>
  );
}
