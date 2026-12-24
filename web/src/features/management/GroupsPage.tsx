import { useLocale } from "@/lib/locale";
import { t } from "@/lib/messages";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { ErrorNotice, PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { apiFailureMessage } from "@/lib/api";
import { useAssignmentRules, useProfiles, useRemoveAssignmentRule, type AssignmentRule } from "@/lib/management";
import { useEndpoints, useIsAdmin } from "@/lib/queries";
import { describeConditions, newRule } from "./assignmentRule";
import { ConfirmDialog } from "./ConfirmDialog";
import { ConsoleTable, TableCount, TableSearch, TableTools } from "./ConsoleTable";
import { RuleEditor } from "./RuleEditor";

export function GroupsPage() {
  useLocale();
  const isAdmin = useIsAdmin();
  const [automatic, setAutomatic] = useState(false);
  const profiles = useProfiles();
  const endpoints = useEndpoints();
  const groups = new Map<string, { online: number; total: number; version?: number }>();
  for (const profile of profiles.data ?? []) {
    groups.set(profile.vdom, { online: 0, total: 0, version: profile.version });
  }
  for (const endpoint of endpoints.data ?? []) {
    if (endpoint.status !== "registered") continue;
    const name = endpoint.effective_vdom;
    const group = groups.get(name) ?? { online: 0, total: 0 };
    group.total++;
    if (endpoint.online) group.online++;
    groups.set(name, group);
  }

  return <div className="space-y-3">
    <PageHeader title={t("Grupos")} />
    <div role="group" aria-label={t("Gerenciar grupos")} className="flex flex-wrap border-b border-line">
      {[t("Grupos de dispositivos"), t("Regras automáticas")].map((title, index) =>
        <button key={title} type="button" aria-pressed={automatic === (index === 1)} onClick={() => setAutomatic(index === 1)}
          className="border-b-[3px] border-transparent px-3 py-2 text-sm hover:bg-surface aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-rsm-blue-dark">
          {title}
        </button>)}
    </div>
    {profiles.isError ? <ErrorNotice message={`${apiFailureMessage(profiles.error)} ${t("Não foi possível atualizar os perfis.")}`} onRetry={() => void profiles.refetch()} /> : null}
    {endpoints.isError ? <ErrorNotice message={`${apiFailureMessage(endpoints.error)} ${t("Não foi possível atualizar os dispositivos.")}`} onRetry={() => void endpoints.refetch()} /> : null}
    {profiles.isPending || endpoints.isPending ? <p role="status">{t("Carregando grupos…")}</p> : null}
    {automatic ? <AutomaticRules profiles={profiles} endpoints={endpoints} /> : (
      <Card>
        <CardHeader title={t("Dispositivos por grupo")}
          description={isAdmin ? t("Para mover uma ou mais máquinas, escolha o grupo na lista de dispositivos.") : t("Máquinas registradas por grupo e versão publicada do perfil.")}
          action={<Link to="/endpoints" className="rounded-sm bg-accent px-3 py-2 text-sm font-semibold text-white hover:bg-accent-hover">
            {isAdmin ? t("Mover dispositivos") : t("Ver dispositivos")}
          </Link>} />
        <div className="mt-3">
          <ConsoleTable caption={t("Grupos de dispositivos")} columns={[t("Grupo"), "Online", t("Perfil publicado")]}>
            {Array.from(groups, ([name, group]) => (
              <tr key={name}>
                <td className="max-w-60 font-semibold wrap-anywhere">{name || t("Sem grupo")}</td>
                <td className="whitespace-nowrap tabular-nums">
                  {endpoints.data ? <span className={group.online ? "text-rsm-green" : "text-ink-muted"}>{group.online} {t("de")} {group.total}</span> : "—"}
                </td>
                <td>{group.version !== undefined ? `v${group.version}` : profiles.data ? t("Sem perfil") : "—"}</td>
              </tr>
            ))}
          </ConsoleTable>
          {profiles.isSuccess && endpoints.isSuccess && !groups.size ? <p className="p-4 text-sm text-ink-muted">{t("Nenhum grupo cadastrado.")}</p> : null}
        </div>
      </Card>
    )}
  </div>;
}

interface AutomaticRulesProps {
  profiles: ReturnType<typeof useProfiles>;
  endpoints: ReturnType<typeof useEndpoints>;
}

function AutomaticRules({ profiles, endpoints }: AutomaticRulesProps) {
  const isAdmin = useIsAdmin();
  const rules = useAssignmentRules();
  const remove = useRemoveAssignmentRule();
  const [editing, setEditing] = useState<{ initial: AssignmentRule; creating: boolean }>();
  const [deleting, setDeleting] = useState<AssignmentRule | null>(null);
  const [saved, setSaved] = useState("");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const all = rules.data ?? [];
  const rows = all.filter(rule =>
    [rule.id, rule.target_vdom, describeConditions(rule)].some(value => value.toLowerCase().includes(query))
  ).sort((a, b) => a.priority - b.priority);
  const available = rules.isSuccess && profiles.isSuccess && endpoints.isSuccess;
  function edit(initial: AssignmentRule, creating = false) {
    setSaved("");
    setEditing({ initial, creating });
  }

  return <Card>
    <p className="px-4 py-3 text-sm text-ink-soft">
      {t("Vale a primeira regra ativa que atender a todas as condições. O menor número de prioridade vem primeiro. Atribuições manuais usam prioridade 1.")}
    </p>
    {rules.isError ? <ErrorNotice message={`${apiFailureMessage(rules.error)} ${t("Não foi possível atualizar as regras.")}`} onRetry={() => void rules.refetch()} /> : null}
    <TableTools>
      {isAdmin ? <Button disabled={!available || !profiles.data?.length} onClick={() => edit(newRule(all), true)}>
        <Plus aria-hidden="true" className="size-4" />{t("Nova regra")}
      </Button> : null}
      <TableSearch label={t("Buscar regras")} placeholder={t("Regra, grupo ou condição")} value={search} onChange={setSearch} />
    </TableTools>
    {saved ? <p role="status" className="p-3 text-sm wrap-anywhere text-rsm-green">{saved}</p> : null}
    {isAdmin && profiles.isSuccess && !profiles.data.length ? <p className="p-3 text-sm">{t("Publique um perfil para escolher o grupo de destino.")}</p> : null}
    <ConsoleTable caption={t("Regras automáticas")} columns={[t("Condições"), t("Grupo de destino"), t("Estado"), t("Prioridade"), ...(isAdmin ? [t("Ações")] : [])]}>
      {rows.map(rule => (
        <tr key={rule.id}>
          <td className="min-w-44 max-w-xl wrap-anywhere">
            <span className="block font-semibold">{describeConditions(rule)}</span>
            <span className="block text-xs text-ink-muted">{rule.id}</span>
          </td>
          <td className="max-w-40 wrap-anywhere">{rule.target_vdom}</td>
          <td>{rule.enabled ? <span className="text-rsm-green">{t("Ativa")}</span> : t("Inativa")}</td>
          <td className="tabular-nums">{rule.priority}</td>
          {isAdmin ? <td className="w-px">
            <div className="flex gap-2">
              <Button size="sm" disabled={!available} aria-label={`${t("Editar regra")} ${rule.id}`} onClick={() => edit(rule)}>{t("Editar")}</Button>
              <Button size="sm" disabled={!available} aria-label={`${t("Excluir regra")} ${rule.id}`} onClick={() => { remove.reset(); setSaved(""); setDeleting(rule); }}>{t("Excluir")}</Button>
            </div>
          </td> : null}
        </tr>
      ))}
    </ConsoleTable>
    {rules.isPending ? <p role="status" className="p-4">{t("Carregando regras…")}</p> : null}
    {rules.data && !rows.length ? <p className="p-4 text-sm text-ink-muted">{all.length ? t("Nenhuma regra corresponde à busca.") : t("Nenhuma regra cadastrada.")}</p> : null}
    {rules.data ? <TableCount shown={rows.length} total={all.length} noun={t("regras")} /> : null}
    {isAdmin && editing ? <RuleEditor {...editing} rules={all} devices={endpoints.data ?? []} available={available}
      groups={(profiles.data ?? []).map(profile => profile.vdom)}
      onClose={() => setEditing(undefined)} onSaved={id => { setEditing(undefined); setSaved(`${t("Regra")} ${id} ${t("salva.")}`); }} /> : null}
    {isAdmin && deleting && available ? <ConfirmDialog title={t("Excluir regra")} message={`${t("Excluir")} ${deleting.id} ${t("recalcula o grupo das máquinas correspondentes.")}`} confirm={t("Confirmar exclusão da regra")} pending={remove.isPending} error={remove.isError} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })} /> : null}
  </Card>;
}
