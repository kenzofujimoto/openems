import { useLocale } from "@/lib/locale";
import { t } from "@/lib/messages";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Monitor, Search, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { ErrorNotice, PageHeader } from "@/components/PageHeader";
import { ConnectionDot, PolicyBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { apiFailureMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatNumber, relativeTime } from "@/lib/format";
import { moveEndpointRule, useProfiles, useSaveAssignmentRule } from "@/lib/management";
import { useEndpoints, useIsAdmin } from "@/lib/queries";
import type { Endpoint } from "@/lib/schemas";
import { connectionStatus, policyStatus } from "@/lib/status";
import { directorySearch, groupCounts, matchesStatus, osFamily, platforms, type DirectorySearch } from "./directory";
import { EndpointSheet } from "./EndpointSheet";
import { ReleaseDialog } from "./ReleaseDialog";

const FILTERS: Array<{ id: DirectorySearch["status"]; label: string }> = [
  { id: undefined, get label() { return t("Todos"); } },
  { id: "online", label: "Online" },
  { id: "offline", label: "Offline" },
  { id: "applied", get label() { return t("Aplicada"); } },
  { id: "pending", get label() { return t("Pendente"); } },
  { id: "error", get label() { return t("Erro"); } },
  { id: "unsupported", get label() { return t("Incompatível"); } },
];

const field = "h-8 rounded-sm border border-control bg-surface px-2 text-[13px] text-ink";
const label = (endpoint: Endpoint) => endpoint.hostname || endpoint.devid;

export function EndpointsPage() {
  useLocale();
  const endpoints = useEndpoints();
  const isAdmin = useIsAdmin();
  const profiles = useProfiles();
  const save = useSaveAssignmentRule();
  const navigate = useNavigate({ from: "/endpoints" });
  const { status, platform } = directorySearch.parse(useSearch({ strict: false }));
  const [group, setGroup] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [bulkTarget, setBulkTarget] = useState("");
  const [moved, setMoved] = useState("");
  const [failure, setFailure] = useState("");

  const devices = endpoints.data ?? [];
  const published = (profiles.data ?? []).map((profile) => profile.vdom).sort((a, b) => a.localeCompare(b));
  const groups = groupCounts(devices, published);
  const unavailable = !endpoints.isSuccess || !profiles.isSuccess;
  const blocked = unavailable || save.isPending;
  if (group !== null && !groups.some(([name]) => name === group)) groups.push([group, 0]);
  const needle = query.trim().toLowerCase();
  const rows = devices.filter((endpoint) =>
    (group === null || endpoint.effective_vdom === group) &&
    (!platform || osFamily(endpoint.os) === platform) &&
    matchesStatus(endpoint, status) &&
    (!needle || [endpoint.devid, endpoint.hostname, endpoint.os, endpoint.effective_vdom, endpoint.fctver]
      .some((value) => value.toLowerCase().includes(needle))),
  );
  const targets = rows.filter((endpoint) => picked.includes(endpoint.devid) && endpoint.hostname);
  const selectedEndpoint = devices.find((endpoint) => endpoint.devid === selected) ?? null;

  function filterBy(search: DirectorySearch, nextGroup = group, nextQuery = query) {
    setGroup(nextGroup);
    setQuery(nextQuery);
    setPicked([]);
    if (status !== search.status || platform !== search.platform) {
      void navigate({ search, replace: true, resetScroll: false });
    }
  }

  async function move(items: Endpoint[], destination: string) {
    setMoved("");
    setFailure("");
    for (const endpoint of items) {
      try {
        await save.mutateAsync(moveEndpointRule(endpoint.hostname, destination));
        setPicked((current) => current.filter((id) => id !== endpoint.devid));
      } catch {
        setFailure(`${t("Não foi possível mover")} ${label(endpoint)} ${t("para")} ${destination}${t(". Verifique o grupo e tente novamente.")}`);
        return;
      }
    }
    setMoved(`${items.length} ${items.length === 1 ? t("máquina movida") : t("máquinas movidas")} ${t("para")} ${destination}.`);
  }

  return (
    <div className="space-y-3">
      <PageHeader title={t("Dispositivos")}
        description={endpoints.data ? `${devices.length} ${devices.length === 1 ? t("dispositivo cadastrado") : t("dispositivos cadastrados")}` : undefined}
        actions={isAdmin && endpoints.isSuccess ? <ReleaseDialog groups={groups.filter(([name, count]) => name && count > 0).map(([name]) => name)} /> : null}
      />
      {endpoints.isError ? <ErrorNotice message={`${apiFailureMessage(endpoints.error)} ${endpoints.data ? t("Os dados dos dispositivos podem estar desatualizados.") : t("Não foi possível carregar os dispositivos.")}`} onRetry={() => void endpoints.refetch()} /> : null}
      {profiles.isError ? <ErrorNotice message={`${apiFailureMessage(profiles.error)} ${profiles.data ? t("Os grupos publicados podem estar desatualizados.") : t("Não foi possível carregar os grupos publicados.")}`} onRetry={() => void profiles.refetch()} /> : null}
      {endpoints.isPending ? <p role="status">{t("Carregando dispositivos…")}</p> : null}
      {endpoints.data ? (
        <Card className="min-w-0 overflow-hidden">
          <div role="group" aria-label={t("Filtrar dispositivos")} className="flex flex-wrap gap-x-1 border-b border-line px-2">
            {FILTERS.map((item) => (
              <button key={item.id ?? "all"} type="button" aria-pressed={status === item.id}
                onClick={() => filterBy({ status: item.id, platform })}
                className={cn("border-b-[3px] border-transparent px-2.5 py-2.5 text-[13px] hover:bg-canvas",
                  status === item.id && "border-accent font-semibold text-rsm-blue-dark")}>
                {item.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label={t("Busca e filtros")} className="flex flex-wrap items-center gap-2 bg-toolbar px-3 py-2">
            <label className="relative min-w-0 grow basis-60 sm:max-w-xs">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-muted" />
              <input type="search" aria-label={t("Buscar endpoints")} placeholder={t("Buscar por nome, ID ou grupo")} value={query}
                onChange={(event) => filterBy({ status, platform }, group, event.target.value)}
                className={cn(field, "w-full border-0 pl-8")} />
            </label>
            <select aria-label={t("Filtrar por grupo")} className={cn(field, "min-w-0 max-w-full sm:max-w-60")}
              value={group === null ? "" : `group:${group}`}
              onChange={(event) => filterBy({ status, platform }, event.target.value ? event.target.value.slice("group:".length) : null)}>
              <option value="">{t("Todos os grupos (")}{formatNumber(devices.length)})</option>
              {groups.map(([name, count]) => <option key={name} value={`group:${name}`}>{name || t("Sem grupo")} ({formatNumber(count)})</option>)}
            </select>
            <select aria-label={t("Sistema operacional")} className={cn(field, "max-w-full")} value={platform ?? ""}
              onChange={(event) => filterBy(directorySearch.parse({ status, platform: event.target.value }))}>
              <option value="">{t("Todos os sistemas")}</option>
              {platforms.map((name) => <option key={name} value={name}>{name === "Outros" ? t("Outros") : name}</option>)}
            </select>
            {group !== null || query || status || platform ? (
              <button type="button" className="px-1 text-xs text-white underline underline-offset-2" onClick={() => filterBy({}, null, "")}>{t("Limpar filtros")}</button>
            ) : null}
            <span className="ml-auto text-xs text-white tabular-nums" aria-live="polite">{rows.length} {t("de")} {devices.length}</span>
          </div>
          {isAdmin && targets.length ? <div className="flex flex-wrap items-center gap-3 border-b border-line bg-rsm-blue-soft px-3 py-2 text-sm">
            <span className="font-medium">{targets.length} {t("selecionados")}</span>
            <select aria-label={t("Mover selecionados para o grupo")} className={cn(field, "max-w-full")} value={bulkTarget} disabled={blocked}
              onChange={(event) => setBulkTarget(event.target.value)}>
              <option value="" disabled>{t("Escolha um grupo")}</option>
              {published.map((vdom) => <option key={vdom} value={vdom}>{vdom}</option>)}
            </select>
            <Button size="sm" variant="primary" disabled={!published.includes(bulkTarget) || blocked}
              onClick={() => void move(targets, bulkTarget)}>{t("Mover selecionados")}</Button>
          </div> : null}
          {moved ? <p role="status" className="border-b border-line px-3 py-2 text-sm text-rsm-green">{moved}</p> : null}
          {save.isPending ? <p role="status" className="px-3 py-2 text-sm">{t("Salvando atribuição…")}</p> : null}
          {failure ? <p role="alert" className="bg-danger-soft px-3 py-2 text-sm text-danger">{failure}</p> : null}
          <div className="overflow-x-auto">
            <table aria-label={t("Dispositivos")} className="w-full text-left text-[13px] whitespace-nowrap">
              <thead className="bg-canvas text-ink-soft">
                <tr className="*:px-3 *:py-2.5 *:font-semibold">
                  {isAdmin ? <th className="w-9"><span className="sr-only">{t("Selecionar")}</span></th> : null}
                  <th>{t("Dispositivo")}</th><th>{t("Conexão")}</th><th>{t("Política")}</th><th>{t("Grupo")}</th><th>{t("Sistema")}</th><th>{t("Último contato")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-t border-line">
                {rows.map((endpoint) => (
                  <tr key={endpoint.devid} className="hover:bg-rsm-blue-soft/60 *:px-3 *:py-2">
                    {isAdmin ? <td>
                      <input type="checkbox" aria-label={`${t("Selecionar")} ${label(endpoint)}`} className="size-3.5 accent-accent"
                        disabled={!endpoint.hostname || blocked} checked={picked.includes(endpoint.devid)}
                        onChange={(event) => setPicked(event.target.checked ? [...picked, endpoint.devid] : picked.filter((id) => id !== endpoint.devid))} />
                    </td> : null}
                    <td>
                      <button type="button" aria-label={`${t("Abrir")} ${endpoint.devid}`} onClick={() => setSelected(endpoint.devid)}
                        className="flex items-center gap-2 text-left hover:text-rsm-blue-dark">
                        <Monitor aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
                        <span className="min-w-36 max-w-80 wrap-anywhere whitespace-normal">
                          <span className="block font-semibold">{label(endpoint)}</span>
                          {endpoint.hostname ? <span className="block text-xs text-ink-muted">{endpoint.devid}</span> : null}
                        </span>
                      </button>
                    </td>
                    <td><ConnectionDot status={connectionStatus(endpoint)} /></td>
                    <td>
                      <PolicyBadge status={policyStatus(endpoint)} />
                      {endpoint.missing_capabilities.length ? <span className="mt-1 flex items-center gap-1 text-xs text-warning">
                        <TriangleAlert aria-hidden="true" className="size-3" />{t("Incompatível")}
                      </span> : null}
                    </td>
                    <td>{isAdmin && endpoint.hostname ? (
                      <select aria-label={`${t("Grupo de")} ${label(endpoint)}`} className={cn(field, "max-w-36")} value={endpoint.effective_vdom}
                        disabled={blocked || !published.length} onChange={(event) => void move([endpoint], event.target.value)}>
                        {!published.includes(endpoint.effective_vdom) ? <option value={endpoint.effective_vdom} disabled>{endpoint.effective_vdom || t("Sem grupo")}</option> : null}
                        {published.map((vdom) => <option key={vdom} value={vdom}>{vdom}</option>)}
                      </select>
                    ) : endpoint.effective_vdom || t("Sem grupo")}</td>
                    <td className="text-ink-soft">{endpoint.os || "—"}<span className="block text-xs text-ink-muted">{t("Agente")} {endpoint.fctver || "—"}</span></td>
                    <td className="text-ink-soft">{relativeTime(endpoint.last_seen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length ? <p className="px-4 py-8 text-center text-sm text-ink-muted">
              {devices.length ? t("Nenhum endpoint corresponde aos filtros.") : t("Nenhum dispositivo cadastrado.")}
            </p> : null}
          </div>
        </Card>
      ) : null}
      <EndpointSheet endpoint={selectedEndpoint} readOnly={endpoints.isError} onClose={() => setSelected(null)} />
    </div>
  );
}
