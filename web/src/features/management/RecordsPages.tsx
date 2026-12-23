import { useState } from "react";
import { Download, FilterX } from "lucide-react";
import { ErrorNotice, InfoNotice, PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { eventDetail } from "@/features/dashboard/widgets";
import { FIELD_CLASS } from "@/features/locations/LocationDialog";
import { formatDateTime, formatNumber } from "@/lib/format";
import { downloadCsv, useAudit } from "@/lib/management";
import { useEvents, useOverview } from "@/lib/queries";
import type { EventKind, FleetEvent } from "@/lib/schemas";
import { ConsoleTable, TableCount, TableSearch, TableTools } from "./ConsoleTable";

const KINDS: Record<EventKind, string> = {
  web_block: "Site bloqueado",
  web_monitor: "Domínio monitorado",
  app_block: "Aplicativo bloqueado",
  app_network_block: "Conexão do aplicativo bloqueada",
  app_control_applied: "Política de aplicativos aplicada",
  app_network_policy: "Regra de rede aplicada",
  usb_block: "USB bloqueado",
  usb_read_only: "USB em somente leitura",
  tamper: "Tentativa de adulteração",
  policy_error: "Erro de política",
};
const EVENT_COLUMNS = ["Data", "Endpoint", "Tipo", "Detalhe", "Origem", "Ocorrências"];
const AUDIT_COLUMNS = ["Data", "Usuário", "Ação", "Alvo", "Metadados"];

function CsvExport({ disabled, download }: { disabled: boolean; download: () => void }) {
  const [failed, setFailed] = useState(false);
  function exportRows() {
    try {
      download();
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {failed ? <span role="alert" className="text-sm text-danger">Não foi possível exportar. Tente de novo.</span> : null}
      <Button disabled={disabled} onClick={exportRows}><Download className="size-4" aria-hidden="true" />Exportar CSV</Button>
    </div>
  );
}

function ClearFilters({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return <Button disabled={disabled} onClick={onClick}><FilterX aria-hidden="true" className="size-4" />Limpar filtros</Button>;
}

function RecordFilter({ label, all, options, value, onChange }: {
  label: string; all: string; options: string[]; value: string; onChange: (value: string) => void;
}) {
  // Keep a selected device selectable if a background refresh removes its last event.
  const values = [...new Set([...options, value])].filter(Boolean).sort();
  return (
    <select aria-label={label} className={`${FIELD_CLASS} sm:w-auto sm:max-w-64`} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{all}</option>
      {values.map((option) => <option key={option}>{option}</option>)}
    </select>
  );
}

function eventRow(event: FleetEvent) {
  return {
    ...event,
    type: KINDS[event.kind],
    description: eventDetail({ ...event, count: 1 }),
    origin: event.source === "dns" ? "DNS" : "",
    occurrences: event.count ?? 1,
  };
}

function eventTone(kind: EventKind) {
  if (kind === "policy_error" || kind === "tamper" || kind.endsWith("_block")) return "bg-danger-soft text-danger";
  if (kind === "usb_read_only") return "bg-warning-soft text-warning";
  return "bg-rsm-blue-soft text-rsm-blue-dark";
}

export function EventsPage() {
  const events = useEvents(1000);
  const overview = useOverview();
  const [kind, setKind] = useState("");
  const [device, setDevice] = useState("");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const all = events.data ?? [];
  const rows = all
    .filter((event) => (!kind || event.kind === kind) && (!device || device === event.devid))
    .map(eventRow)
    .filter((row) => `${row.devid} ${row.description} ${row.type} ${row.origin}`.toLowerCase().includes(query));

  function download() {
    downloadCsv("openems-events.csv", [
      EVENT_COLUMNS,
      ...rows.map((row) => [row.at, row.devid, row.type, row.description, row.origin, row.occurrences]),
    ]);
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Eventos" description="Até mil registros recentes. A exportação inclui apenas os resultados dos filtros."
        actions={<CsvExport disabled={!rows.length} download={download} />} />
      {events.isError ? <ErrorNotice message="Não foi possível carregar os eventos." onRetry={() => void events.refetch()} /> : null}
      <Card>
        <TableTools>
          <select aria-label="Tipo de evento" className={`${FIELD_CLASS} sm:w-auto sm:max-w-64`} value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="">Todos os tipos</option>
            {Object.entries(KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <RecordFilter label="Dispositivo" all="Todos os dispositivos" options={all.map((event) => event.devid)} value={device} onChange={setDevice} />
          <TableSearch label="Buscar eventos" placeholder="Dispositivo, tipo ou detalhe" value={search} onChange={setSearch} />
          <ClearFilters disabled={!kind && !search && !device} onClick={() => { setKind(""); setSearch(""); setDevice(""); }} />
        </TableTools>
        <ConsoleTable caption="Eventos dos endpoints" columns={EVENT_COLUMNS}>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="whitespace-nowrap text-ink-muted">{formatDateTime(row.at)}</td>
              <td className="max-w-56 font-semibold break-words">{row.devid}</td>
              <td><span className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${eventTone(row.kind)}`}>{row.type}</span></td>
              <td className="max-w-xl min-w-44 break-words">{row.description}</td>
              <td>{row.origin || "—"}</td>
              <td className="tabular-nums">{formatNumber(row.occurrences)}</td>
            </tr>
          ))}
        </ConsoleTable>
        {events.isPending ? <p role="status" className="p-4">Carregando eventos…</p> : null}
        {events.data === null ? <p className="p-4 text-sm">O servidor não oferece o histórico de eventos.</p> : null}
        {events.data && !rows.length ? <p className="p-4 text-sm text-ink-muted">Nenhum evento corresponde aos filtros.</p> : null}
        {events.data ? <TableCount shown={rows.length} total={all.length} noun="eventos" /> : null}
      </Card>
      <InfoNotice>
        Os registros de uso dos dispositivos contêm dados pessoais. Consultas DNS não comprovam visitas nem identificam a pessoa.
        O monitoramento registra a consulta sem bloquear o domínio.
        {overview.data?.retention_days !== undefined ? ` Retenção no servidor de ${overview.data.retention_days} dias.` : " A retenção é definida no servidor."}
      </InfoNotice>
    </div>
  );
}

export function AuditPage() {
  const audit = useAudit();
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const query = search.trim().toLowerCase();
  const all = audit.data ?? [];
  const rows = all.filter((entry) => (!action || action === entry.action) &&
    (!query || `${entry.actor} ${entry.action} ${entry.target} ${JSON.stringify(entry.metadata)}`.toLowerCase().includes(query)));

  function download() {
    downloadCsv("openems-audit.csv", [
      AUDIT_COLUMNS,
      ...rows.map((entry) => [entry.ts, entry.actor, entry.action, entry.target, JSON.stringify(entry.metadata)]),
    ]);
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Auditoria" description="Até mil ações administrativas recentes. A exportação inclui apenas os resultados dos filtros."
        actions={<CsvExport disabled={!rows.length} download={download} />} />
      {audit.isError ? <ErrorNotice message="Não foi possível carregar a auditoria." onRetry={() => void audit.refetch()} /> : null}
      <Card>
        <TableTools>
          <RecordFilter label="Ação administrativa" all="Todas as ações" options={all.map((entry) => entry.action)} value={action} onChange={setAction} />
          <TableSearch label="Buscar auditoria" placeholder="Usuário, ação, alvo ou metadados" value={search} onChange={setSearch} />
          <ClearFilters disabled={!action && !search} onClick={() => { setSearch(""); setAction(""); }} />
        </TableTools>
        <ConsoleTable caption="Ações administrativas" columns={AUDIT_COLUMNS}>
          {rows.map((entry, index) => (
            <tr key={`${entry.ts}:${index}`}>
              <td className="whitespace-nowrap text-ink-muted">{formatDateTime(entry.ts)}</td>
              <td className="max-w-56 font-semibold break-words">{entry.actor}</td>
              <td className="max-w-64 break-words">{entry.action}</td>
              <td className="max-w-56 break-words">{entry.target || "—"}</td>
              <td>
                <details>
                  <summary className="cursor-pointer whitespace-nowrap text-rsm-blue-dark">Ver metadados</summary>
                  <pre className="mt-2 max-w-md overflow-x-auto text-xs break-all whitespace-pre-wrap">{JSON.stringify(entry.metadata, null, 2)}</pre>
                </details>
              </td>
            </tr>
          ))}
        </ConsoleTable>
        {audit.isPending ? <p role="status" className="p-4">Carregando auditoria…</p> : null}
        {audit.data && !rows.length ? <p className="p-4 text-sm text-ink-muted">Nenhuma ação corresponde aos filtros.</p> : null}
        {audit.data ? <TableCount shown={rows.length} total={all.length} noun="registros" /> : null}
      </Card>
    </div>
  );
}
