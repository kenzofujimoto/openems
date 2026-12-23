import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/Button";
import type { Profile, PolicyBody } from "@/lib/management";
import type { Endpoint } from "@/lib/schemas";

const labels: Record<string, string> = {
  blocked: "Bloqueios", allowed: "Permissões", domain_rules: "Ordem e ações dos domínios",
  category_actions: "Ações por categoria", blocked_categories: "Categorias bloqueadas",
  monitor_all: "Monitoramento", safe_search: "SafeSearch", scheduled: "Horários", timezone: "Fuso horário",
  execution_rules: "Regras de execução", network_blocked: "Bloqueios de rede", rules: "Regras USB",
  default_action: "Ação padrão", actions: "Catálogo de aplicativos",
};

function describe(value: unknown) {
  if (Array.isArray(value)) return value.length;
  if (value === true) return "Sim";
  if (value === false) return "Não";
  if (value === "block_network") return "Bloquear rede";
  if (value === "block") return "Bloquear";
  if (value === "allow") return "Permitir";
  if (value === "read_only") return "Somente leitura";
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
        <div className="flex justify-between gap-2"><span>{labels[key]}</span><b>{from === to ? "Alterado" : `${from} → ${to}`}</b></div>
        {Object.entries(catalog).map(([id, decision]) => <p key={id} className="wrap-anywhere text-ink-soft">{id} · {describe(decision)}</p>)}
        {added.length ? <p className="wrap-anywhere text-ink-soft">Inclusões · {added.join(", ")}</p> : null}
        {removed.length ? <p className="wrap-anywhere text-ink-soft">Remoções · {removed.join(", ")}</p> : null}
      </li>;
    });
  });
}

export function PublicationReview({ profile, vdom, draft, members, pending, cancel, submit }: {
  profile?: Profile; vdom: string; draft: PolicyBody; members: Endpoint[];
  pending: boolean; cancel: () => void; submit: () => void;
}) {
  const edits = changes(profile, draft);
  const offline = members.filter(member => !member.online).length;
  return <Dialog.Root open onOpenChange={open => { if (!open && !pending) cancel(); }}><Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
    <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(95vw,30rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card border border-line bg-surface p-5 text-sm shadow-xl">
      <Dialog.Title className="text-lg font-semibold">Revisar publicação</Dialog.Title>
      <Dialog.Description className="mt-2 wrap-anywhere">Grupo <b>{vdom}</b> · {members.length} dispositivo{members.length === 1 ? "" : "s"} · {offline} offline</Dialog.Description>
      {edits.length ? <ul className="my-3 max-h-[35vh] overflow-y-auto border-t border-line">{edits}</ul> : <p className="my-3">{profile ? "Nenhuma mudança nas regras. A publicação cria uma nova versão." : "Primeira política deste grupo."}</p>}
      <p className="text-ink-soft">{members.length ? "Cada dispositivo confirma a aplicação ao sincronizar. Os offline recebem a versão quando voltarem." : "A política valerá quando houver dispositivos neste grupo."}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button disabled={pending} onClick={cancel}>Cancelar</Button>
        <Button disabled={pending} variant="primary" onClick={submit}>{pending ? "Publicando…" : "Confirmar publicação"}</Button>
      </div>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}
