import { t } from "@/lib/messages";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/Button";
import type { Profile, PolicyBody } from "@/lib/management";
import type { Endpoint } from "@/lib/schemas";

const labels: Record<string, string> = {
  get blocked() { return t("Bloqueios"); }, get allowed() { return t("Permissões"); }, get domain_rules() { return t("Ordem e ações dos domínios"); },
  get category_actions() { return t("Ações por categoria"); }, get blocked_categories() { return t("Categorias bloqueadas"); },
  get monitor_all() { return t("Monitoramento"); }, safe_search: "SafeSearch", get scheduled() { return t("Horários"); }, get timezone() { return t("Fuso horário"); },
  get execution_rules() { return t("Regras de execução"); }, get network_blocked() { return t("Bloqueios de rede"); }, get rules() { return t("Regras USB"); },
  get default_action() { return t("Ação padrão"); }, get actions() { return t("Catálogo de aplicativos"); },
};

function describe(value: unknown) {
  if (Array.isArray(value)) return value.length;
  if (value === true) return t("Sim");
  if (value === false) return t("Não");
  if (value === "block_network") return t("Bloquear rede");
  if (value === "block") return t("Bloquear");
  if (value === "allow") return t("Permitir");
  if (value === "read_only") return t("Somente leitura");
  if (typeof value === "object" && value) return Object.keys(value).length;
  return String(value ?? "—");
}

function changes(profile: Profile | undefined, draft: PolicyBody) {
  return Object.keys(draft).flatMap(section => {
    const next = (draft[section] ?? {}) as Record<string, unknown>;
    const before = (profile?.body[section] ?? {}) as Record<string, unknown>;
    const keys = [...new Set([...Object.keys(next), ...Object.keys(before)])];
    return keys.filter(key => labels[key] && JSON.stringify(next[key]) !== JSON.stringify(before[key])).map(key => {
      const from = describe(before[key]);
      const to = describe(next[key]);
      const catalog = key === "actions" ? (next[key] ?? {}) as Record<string, unknown> : {};
      const items = Array.isArray(next[key]) && next[key].every((item: unknown) => typeof item === "string") ? next[key] as string[] : [];
      const previous = Array.isArray(before[key]) ? before[key] as unknown[] : [];
      const added = items.filter(item => !previous.includes(item));
      const removed = previous.filter(item => typeof item === "string" && !items.includes(item));
      return <li key={section + key} className="border-b border-line py-2">
        <div className="flex justify-between gap-2"><span>{labels[key]}</span><b>{from === to ? t("Alterado") : `${from} → ${to}`}</b></div>
        {Object.entries(catalog).map(([id, decision]) => <p key={id} className="wrap-anywhere text-ink-soft">{id} · {describe(decision)}</p>)}
        {added.length ? <p className="wrap-anywhere text-ink-soft">{t("Inclusões ·")} {added.join(", ")}</p> : null}
        {removed.length ? <p className="wrap-anywhere text-ink-soft">{t("Remoções ·")} {removed.join(", ")}</p> : null}
      </li>;
    });
  });
}

export function PublicationReview({ profile, vdom, draft, members, pending, cancel, submit }: {
  profile?: Profile; vdom: string; draft: PolicyBody; members: Endpoint[];
  pending: boolean; cancel: () => void; submit: () => void;
}) {
  const edits = changes(profile, draft);
  const appearance = draft.block_page;
  const original = profile?.body.block_page;
  const changed = JSON.stringify(appearance) !== JSON.stringify(original);
  const unsupported = members.filter(member => !member.host_tags.includes("block-page:v1"));
  if (changed) {
    edits.push(<li key="block_page" className="space-y-1 border-b border-line py-2 wrap-anywhere">
      <b>{t("Página de bloqueio")}</b>
      {appearance ? <>
        <p>{appearance.organization} · {appearance.title}</p>
        <p className="whitespace-pre-line">{appearance.message}</p>
        {appearance.contact && <p>{appearance.contact}</p>}
        {appearance.footer && <p>{appearance.footer}</p>}
        <p>{appearance.primary_color} · {appearance.secondary_color}</p>
        <p>{t("Exibir categoria")} · {appearance.show_category ? t("Sim") : t("Não")}</p>
        {appearance.logo_png !== original?.logo_png && <p>{t("Logo alterado")}</p>}
      </> : <p>{t("Restauração do padrão OpenEMS")}</p>}
    </li>);
  }
  const offline = members.filter(member => !member.online).length;
  return <Dialog.Root open onOpenChange={open => { if (!open && !pending) cancel(); }}><Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
    <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(95vw,30rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card border border-line bg-surface p-5 text-sm shadow-xl">
      <Dialog.Title className="text-lg font-semibold">{t("Revisar publicação")}</Dialog.Title>
      <Dialog.Description className="mt-2 wrap-anywhere">{t("Grupo")} <b>{vdom}</b> · {members.length} {t("dispositivo")}{members.length === 1 ? "" : "s"} · {offline} offline</Dialog.Description>
      {changed && <div className="mt-3 space-y-1 text-warning">
        <p>{t("O agente 1.0.0 não suporta personalização. Atualize o agente para exibir esta página.")}</p>
        <p>{t("Dispositivos sem suporte declarado")} · {unsupported.length}</p>
      </div>}
      {edits.length ? <ul className="my-3 max-h-[35vh] overflow-y-auto border-t border-line">{edits}</ul> : <p className="my-3">{profile ? t("Nenhuma mudança nas regras. A publicação cria uma nova versão.") : t("Primeira política deste grupo.")}</p>}
      <p className="text-ink-soft">{members.length ? t("Cada dispositivo confirma a aplicação ao sincronizar. Os offline recebem a versão quando voltarem.") : t("A política valerá quando houver dispositivos neste grupo.")}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button disabled={pending} onClick={cancel}>{t("Cancelar")}</Button>
        <Button disabled={pending} variant="primary" onClick={submit}>{pending ? t("Publicando…") : t("Confirmar publicação")}</Button>
      </div>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}
