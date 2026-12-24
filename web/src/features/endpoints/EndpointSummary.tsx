import { t } from "@/lib/messages";
import type { ReactNode } from "react";
import { ConnectionDot, PolicyBadge } from "@/components/StatusBadge";
import { formatDateTime, relativeTime } from "@/lib/format";
import type { Endpoint } from "@/lib/schemas";
import { connectionStatus, policyStatus } from "@/lib/status";

const CAPABILITY_LABEL: Record<string, string> = {
  get "block-page:v1"() { return t("Página de bloqueio"); },
  get "web-filter:categories"() { return t("Categorias de sites"); },
  get "web-filter:dns"() { return t("DNS local (curingas, SafeSearch e categorias)"); },
  get "web-filter:v2"() { return t("Horários e SafeSearch"); },
  get "usb-control:v1"() { return t("Controle de armazenamento USB"); },
  get "app-control:wdac"() { return t("Bloqueio antes da execução"); },
  get "app-control:network"() { return t("Bloqueio de rede por aplicativo"); },
};

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[150px_1fr] gap-3 py-2.5 text-sm">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}

/** Status, identity, group and policy confirmation of one endpoint, shared by the sheet and the detail page. */
export function EndpointSummary({ endpoint }: { endpoint: Endpoint }) {
  return <>
    <div className="mb-4 flex flex-wrap gap-3">
      <PolicyBadge status={policyStatus(endpoint)} />
      <ConnectionDot status={connectionStatus(endpoint)} />
    </div>
    {endpoint.missing_capabilities.length ? (
      <div role="note" className="mb-4 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
        <p className="font-medium">{t("Este agente não aplica parte da política")}</p>
        <p className="mt-0.5">
          {t("Sem suporte a:")} {endpoint.missing_capabilities.map((tag) => CAPABILITY_LABEL[tag] ?? tag).join("; ")}{t(". Atualize o agente ou ajuste a política do grupo.")}
        </p>
      </div>
    ) : null}
    <dl className="divide-y divide-line">
      <Row label={t("Sistema")}>{endpoint.os || "—"}</Row>
      <Row label={t("Versão do agente")}>{endpoint.fctver || "—"}</Row>
      <Row label={t("Grupo atribuído")}>{endpoint.effective_vdom}</Row>
      <Row label={t("Local de rede")}>{endpoint.location_name || endpoint.location || t("Fora da rede da empresa")}</Row>
      <Row label={t("Política desejada")}>
        {endpoint.desired_profile ? (
          <>
            {endpoint.desired_profile.vdom} · v{endpoint.desired_profile.version}
            <span className="mt-1 block font-mono text-xs break-all text-ink-muted">{endpoint.desired_profile.digest}</span>
          </>
        ) : t("Sem perfil (liberado)")}
      </Row>
      <Row label={t("Política confirmada")}>
        {endpoint.applied_vdom ? `${endpoint.applied_vdom} · v${endpoint.config_version}` : t("Nenhuma confirmação")}
      </Row>
      <Row label={t("Última aplicação")}>{formatDateTime(endpoint.last_applied)}</Row>
      <Row label={t("Último erro")}>
        {endpoint.last_error ? <span className="text-danger">{endpoint.last_error}</span> : t("Nenhum")}
      </Row>
      <Row label={t("Último contato")}>{relativeTime(endpoint.last_seen)} · {formatDateTime(endpoint.last_seen)}</Row>
      <Row label="Tags">
        {endpoint.host_tags.length ? (
          <span className="flex flex-wrap gap-1.5">
            {endpoint.host_tags.map((tag) => (
              <span key={tag} className="rounded-md bg-canvas px-2 py-0.5 font-mono text-xs text-ink-soft">{tag}</span>
            ))}
          </span>
        ) : t("Nenhuma")}
      </Row>
    </dl>
  </>;
}
