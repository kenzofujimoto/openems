import { t } from "@/lib/messages";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useBlocker } from "@tanstack/react-router";
import { Send, Undo2 } from "lucide-react";
import { ErrorNotice } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api";
import { useProfiles, usePublishProfile, type PolicyBody, type Profile } from "@/lib/management";
import { groupMembers, incompatibleMembers } from "@/lib/policyCompatibility";
import { useEndpoints, useIsAdmin } from "@/lib/queries";
import { FIELD_CLASS } from "@/features/locations/LocationDialog";
import { GroupPicker, rememberGroup, storedGroup } from "./GroupPicker";
import { confirmedFor, PolicySummary } from "./PolicySummary";
import { PublicationReview } from "./PublicationReview";

export { FIELD_CLASS };
type Publication = NonNullable<ReturnType<typeof usePublishProfile>["data"]>;
export interface EditorProps { profile: Profile | undefined; vdom: string; readonly: boolean }
interface WorkspaceActions {
  reload: (publication?: Publication) => void;
  guard: (check: () => boolean) => void;
}
const Workspace = createContext<WorkspaceActions>({ reload: () => {}, guard: () => {} });

export function lines(value: string): string[] { return [...new Set(value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean))]; }
export function record(value: unknown): Record<string, unknown> { return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
export function strings(value: unknown): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []; }
export function TextArea({ label, value, onChange, rows = 4 }: { label: string; value: string; onChange: (value: string) => void; rows?: number }) {
  return <label className="block text-sm text-ink-soft">{label}<textarea className={`mt-1 ${FIELD_CLASS}`} rows={rows} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
export function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="block text-sm text-ink-soft">{label}<input className={`mt-1 ${FIELD_CLASS}`} type={type} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}


function Editor({ initial, children, vdom, readonly }: Omit<EditorProps, "profile"> & { initial?: Profile; children: (props: EditorProps) => ReactNode }) {
  // The editor must keep the digest it actually loaded, even if a background fetch sees a newer revision.
  const [profile] = useState(initial);
  return children({ profile, vdom, readonly });
}

export function PolicyWorkspace({ title, description, publishedOnly = false, children }: { publishedOnly?: boolean; title: string; description: string; children: (props: EditorProps) => ReactNode }) {
  const profiles = useProfiles();
  const [vdom, setVdom] = useState(storedGroup);
  const [revision, setRevision] = useState(0);
  const [published, setPublished] = useState<Publication>();
  const check = useRef<() => boolean>(() => true);
  const readonly = !useIsAdmin();
  const selected = profiles.data?.find(profile => profile.vdom === vdom);
  const reload = (result?: Publication) => {
    setPublished(result);
    setRevision(current => current + 1);
  };
  const select = (next: string) => {
    if (next === vdom || !check.current()) return;
    rememberGroup(next);
    setVdom(next);
    reload();
  };
  const devices = useEndpoints();
  const members = groupMembers(devices.data ?? [], vdom);
  const complete = published && members.length > 0 && !devices.isError && members.every(member => confirmedFor(member, published));
  return <div className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      {publishedOnly ? <h2 className="text-base font-semibold">{title}</h2> : <h1 className="text-[23px] leading-8 font-semibold">{title}</h1>}
      {!publishedOnly && <p className="sr-only">{description}</p>}
      {profiles.data ? <GroupPicker published={profiles.data} value={vdom} onChange={select} readonly={readonly || publishedOnly} /> : null}
    </div>
    {publishedOnly && <p className="text-sm text-ink-soft">{description}</p>}
    {profiles.isError ? <ErrorNotice message={t("Não foi possível carregar as políticas.")} onRetry={() => void profiles.refetch()} /> : null}
    {profiles.isPending ? <p role="status">{t("Carregando políticas…")}</p> : null}
    {published ? <div role="status" className="rounded-sm border border-line bg-surface px-3 py-2 text-sm">
      {t("Perfil")} {published.vdom} v{published.version} {t("publicado ·")} {complete ? t("aplicação confirmada") : devices.isSuccess && !members.length ? t("sem dispositivos no grupo") : t("aguardando confirmação dos agentes")}.
      {published.warnings.length ? <ul className="text-warning">{published.warnings.map(warning => <li key={warning.devid}>{warning.devid}: {warning.missing.join(", ")}</li>)}</ul> : null}
    </div> : null}
    {profiles.data ? <Workspace.Provider value={{ reload, guard: callback => { check.current = callback; } }}>
      <Editor initial={selected} key={revision} vdom={vdom} readonly={readonly}>{children}</Editor>
    </Workspace.Provider> : null}
  </div>;
}

function prepare(profile: Profile | undefined, section: string, build: () => Record<string, unknown>, extend?: (body: PolicyBody) => PolicyBody) {
  try {
    const built: PolicyBody = { ...profile?.body, [section]: build() };
    return { body: extend ? extend(built) : built, error: "" };
  } catch (error) {
    return { body: null, error: error instanceof Error ? error.message : t("Confira os valores da política.") };
  }
}

export function PolicyForm({ profile, vdom, section, readonly, build, extend, submitDisabled = false, children }: EditorProps & {
  submitDisabled?: boolean;
  section: string; build: () => Record<string, unknown>; extend?: (body: PolicyBody) => PolicyBody; children: ReactNode;
}) {
  const publish = usePublishProfile();
  const profiles = useProfiles();
  const endpoints = useEndpoints();
  const { reload, guard } = useContext(Workspace);
  const [review, setReview] = useState<{ body: PolicyBody; targets: string }>();
  const [checking, setChecking] = useState(false);
  const [validation, setValidation] = useState("");
  const candidate = prepare(profile, section, build, extend);
  const [baseline] = useState(() => JSON.stringify(candidate.body));
  const dirty = !readonly && JSON.stringify(candidate.body) !== baseline;
  const busy = checking || publish.isPending;
  const conflict = publish.error instanceof ApiError && [409, 412].includes(publish.error.status);
  const members = groupMembers(endpoints.data ?? [], vdom);
  const dnsCount = members.filter(member => member.host_tags.includes("web-filter:dns")).length;
  const mode = !members.length ? "" : !dnsCount ? t("Modo hosts · sem DNS local") : dnsCount === members.length ? t("DNS local") : t("Modos mistos");
  const canLeave = () => !busy && (!dirty || window.confirm(t("Descartar as alterações não publicadas deste grupo?")));
  useBlocker({ shouldBlockFn: () => !canLeave(), enableBeforeUnload: busy || dirty });
  useEffect(() => { guard(canLeave); });

  async function verify(body: PolicyBody, confirmed = false) {
    if (busy || readonly) return;
    setValidation("");
    setChecking(true);
    const result = await endpoints.refetch();
    setChecking(false);
    setReview(undefined);
    if (!result.isSuccess) return;
    const fresh = groupMembers(result.data, vdom);
    const incompatible = incompatibleMembers(fresh, body);
    if (incompatible.length) {
      const missingDns = incompatible.some(item => item.missing.includes("web-filter:dns"));
      setValidation([
        t("Publicação bloqueada. Há dispositivos sem suporte às regras."),
        missingDns ? t("Use bloqueios simples ou configure o DNS local nos agentes.") : t("Revise as regras ou atualize os agentes."),
        ...incompatible.map(item => `${item.hostname || item.devid} (${item.missing.join(", ")})`),
      ].join(" "));
      return;
    }
    const targets = JSON.stringify(fresh.map(member => member.client_id).sort());
    if (!confirmed) { setReview({ body, targets }); return; }
    if (review?.targets !== targets) {
      setValidation(t("Os dispositivos do grupo mudaram. Revise a publicação novamente."));
      return;
    }
    publish.mutate({ vdom, body, digest: profile?.digest }, { onSuccess: data => reload(data) });
  }

  return <form className="min-w-0 space-y-3" onSubmit={event => {
    event.preventDefault();
    if (readonly || submitDisabled || busy || review || !vdom.trim()) return;
    if (!candidate.body) { setValidation(candidate.error); return; }
    void verify(candidate.body);
  }}>
    {section !== "block_page" && <PolicySummary profile={profile} section={section} members={members} verified={endpoints.isSuccess} />}
    {endpoints.isError ? <ErrorNotice message={t("Não foi possível verificar os dispositivos do grupo.")} onRetry={() => void endpoints.refetch()} /> : null}
    <fieldset disabled={busy} className="min-w-0 space-y-3">{children}</fieldset>
    {!readonly ? <div className="sticky bottom-0 z-10 space-y-2 border-t border-line bg-canvas py-2">
      {validation || publish.isError ? <div role="alert" className="max-h-32 overflow-y-auto rounded-sm bg-danger-soft p-3 text-sm wrap-anywhere text-danger">
        {validation || (conflict ? t("A política foi alterada por outro administrador. Recarregue antes de publicar.") : t("Não foi possível publicar a política. Confira os valores e tente de novo."))}
        {conflict ? <Button className="ml-3" onClick={async () => { if ((await profiles.refetch()).isSuccess) reload(); }}>{t("Recarregar política")}</Button> : null}
      </div> : null}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-xs text-ink-soft">{section === "web_filter" && mode ? `${mode} · ` : ""}{dirty ? t("Alterações não publicadas") : t("Revise antes de publicar")}</span>
        <Button disabled={busy} onClick={() => reload()}><Undo2 aria-hidden size={15} />{t("Descartar alterações")}</Button>
        <Button type="submit" variant="primary" disabled={busy || submitDisabled || !vdom.trim() || !endpoints.isSuccess || profiles.isError || conflict}>
          <Send aria-hidden size={15} />{publish.isPending ? t("Publicando…") : t("Publicar política")}
        </Button>
      </div>
    </div> : null}
    {review && !readonly ? <PublicationReview profile={profile} vdom={vdom} draft={review.body} members={members} pending={busy}
      cancel={() => setReview(undefined)} submit={() => void verify(review.body, true)} /> : null}
  </form>;
}

export function InventorySelector({ devid, onChange }: { devid: string; onChange: (devid: string) => void }) {
  const endpoints = useEndpoints();
  return <div className="mb-4"><label className="block max-w-sm text-sm text-ink-soft">{t("Endpoint do inventário")}<select className={`mt-1 ${FIELD_CLASS}`} value={devid || endpoints.data?.[0]?.devid || ""} onChange={(event) => onChange(event.target.value)}>{endpoints.data?.map((endpoint) => <option key={endpoint.devid} value={endpoint.devid}>{endpoint.hostname || endpoint.devid}</option>)}</select></label>{endpoints.isError ? <ErrorNotice message={t("Não foi possível carregar os endpoints.")} onRetry={() => void endpoints.refetch()} /> : null}</div>;
}
