import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { ConsoleTable, TableCount, TableSearch, TableTools } from "./ConsoleTable";
import { ErrorNotice, InfoNotice, PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, FIELD_CLASS, lines } from "@/features/policies/PolicyWorkspace";
import { useAssignmentRules, useProfiles, useRemoveAssignmentRule, useSaveAssignmentRule, type AssignmentRule, type Condition } from "@/lib/management";
import { useEndpoints, useIsAdmin } from "@/lib/queries";
import type { Endpoint } from "@/lib/schemas";
import { ConfirmDialog } from "./ConfirmDialog";

function empty(): AssignmentRule { return { id: "", target_vdom: "", priority: 100, enabled: true, conditions: [] }; }
function matches(endpoint: Endpoint, condition: Condition): boolean {
  if (condition.field === "host_tag") return typeof condition.value === "string" && endpoint.host_tags.includes(condition.value);
  const actual = endpoint[condition.field];
  if (condition.op === "in") return Array.isArray(condition.value) && condition.value.includes(actual);
  return typeof condition.value === "string" && (condition.op === "equals" ? actual === condition.value : condition.op === "contains" && actual.toLowerCase().includes(condition.value.toLowerCase()));
}

const FIELDS: Record<Condition["field"], string> = {
  os: "Sistema operacional",
  hostname: "Nome do dispositivo",
  fctver: "Versão do agente",
  vdom: "Grupo original",
  host_tag: "Tag do dispositivo",
};

const OPERATORS: Record<Condition["op"], string> = {
  equals: "igual a",
  contains: "contém",
  in: "em lista",
  has_tag: "presente",
};

function describeConditions(rule: AssignmentRule) {
  return rule.conditions.map(({ field, op, value }) =>
    `${FIELDS[field]} ${OPERATORS[op]} ${Array.isArray(value) ? value.join(", ") : value}`
  ).join(" E ") || "Todas as máquinas";
}

export function GroupsPage() {
  const rules = useAssignmentRules();
  const profiles = useProfiles();
  const endpoints = useEndpoints();
  const save = useSaveAssignmentRule();
  const remove = useRemoveAssignmentRule();
  const isAdmin = useIsAdmin();
  const [form, setForm] = useState<AssignmentRule>(empty);
  const [deleting, setDeleting] = useState<AssignmentRule | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const preview = endpoints.data?.filter((endpoint) => form.enabled && form.conditions.every((condition) => matches(endpoint, condition))) ?? [];
  function condition(index: number, patch: Partial<Condition>) { setForm((current) => ({ ...current, conditions: current.conditions.map((value, at) => at === index ? { ...value, ...patch } : value) })); }
  const [search, setSearch] = useState("");
  const editor = useRef<HTMLFormElement>(null);
  const query = search.trim().toLowerCase();
  const rows = (rules.data ?? []).filter((rule) =>
    [rule.id, rule.target_vdom, describeConditions(rule)].some((value) => value.toLowerCase().includes(query)));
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

  function edit(rule: AssignmentRule) {
    setForm(structuredClone(rule));
    save.reset();
    setError("");
    setSaved("");
    editor.current?.querySelector("input")?.focus();
  }

  return <div className="space-y-4">
    <PageHeader title="Grupos e regras" description="A primeira regra ativa em ordem de prioridade que atender todas as condições define o grupo." />
    {profiles.isError ? <ErrorNotice message="Não foi possível carregar os perfis." onRetry={() => void profiles.refetch()} /> : null}
    {endpoints.isError ? <ErrorNotice message="Não foi possível carregar os dispositivos." onRetry={() => void endpoints.refetch()} /> : null}
    <Card>
      <CardHeader title="Grupos de dispositivos" description="Dispositivos registrados por grupo efetivo e versão publicada do perfil." />
      <div className="mt-3">
        <ConsoleTable caption="Grupos de dispositivos" columns={["Grupo", "Online", "Perfil publicado"]}>
          {Array.from(groups, ([name, group]) => (
            <tr key={name}>
              <td className="max-w-60 font-semibold break-words">{name || "Sem grupo"}</td>
              <td className="whitespace-nowrap tabular-nums">
                {endpoints.data ? <span className={group.online ? "text-rsm-green" : "text-ink-muted"}>{group.online} de {group.total}</span> : "—"}
              </td>
              <td>{group.version !== undefined ? `v${group.version}` : profiles.data ? "Sem perfil" : "—"}</td>
            </tr>
          ))}
        </ConsoleTable>
        {profiles.isPending || endpoints.isPending ? <p role="status" className="p-4">Carregando grupos…</p> : null}
        {profiles.isSuccess && endpoints.isSuccess && !groups.size ? <p className="p-4 text-sm text-ink-muted">Nenhum grupo cadastrado.</p> : null}
      </div>
    </Card>
    {rules.isError ? <ErrorNotice message="Não foi possível carregar as regras." onRetry={() => void rules.refetch()} /> : null}
    <Card>
      <CardHeader title="Regras de atribuição" />
      <div className="mt-3">
        <TableTools>
          {isAdmin ? <Button disabled={save.isPending} onClick={() => edit(empty())}><Plus aria-hidden="true" className="size-4" />Nova regra</Button> : null}
          <TableSearch label="Buscar regras" placeholder="Regra, grupo ou condição" value={search} onChange={setSearch} />
        </TableTools>
      </div>
      <ConsoleTable caption="Regras de atribuição" columns={["Prioridade", "Regra", "Grupo", "Condições", "Estado", ...(isAdmin ? ["Ações"] : [])]}>
        {rows.map((rule) => (
          <tr key={rule.id}>
            <td className="tabular-nums">{rule.priority}</td>
            <td className="max-w-52 font-semibold break-words">{rule.id}</td>
            <td className="max-w-40 break-words">{rule.target_vdom}</td>
            <td className="max-w-xl min-w-44 break-words">{describeConditions(rule)}</td>
            <td>{rule.enabled ? <span className="text-rsm-green">Ativa</span> : "Inativa"}</td>
            {isAdmin ? (
              <td className="w-px">
                <div className="flex gap-2">
                  <Button size="sm" disabled={save.isPending} aria-label={`Editar regra ${rule.id}`} onClick={() => edit(rule)}>Editar</Button>
                  <Button size="sm" disabled={save.isPending} aria-label={`Excluir regra ${rule.id}`} onClick={() => { remove.reset(); setDeleting(rule); }}>Excluir</Button>
                </div>
              </td>
            ) : null}
          </tr>
        ))}
      </ConsoleTable>
      {rules.isPending ? <p role="status" className="p-4">Carregando regras…</p> : null}
      {rules.data && !rows.length ? <p className="p-4 text-sm text-ink-muted">{rules.data.length ? "Nenhuma regra corresponde à busca." : "Nenhuma regra cadastrada."}</p> : null}
      {rules.data ? <TableCount shown={rows.length} total={rules.data.length} noun="regras" /> : null}
    </Card>
    {isAdmin ? <Card><CardHeader title="Editor de regra" /><form ref={editor} className="space-y-3 p-4" onSubmit={(event) => {
      event.preventDefault(); setError(""); setSaved("");
      if (!form.id.trim() || !form.target_vdom.trim() || !Number.isInteger(form.priority) || form.priority < 0 || form.priority > 1_000_000) return setError("Informe identificador, grupo de destino e prioridade inteira entre 0 e 1000000.");
      if (form.conditions.some((value) => value.op === "in" ? !Array.isArray(value.value) || !value.value.length : typeof value.value !== "string" || !value.value)) return setError("Preencha o valor de todas as condições. Use uma linha por item no operador 'em lista'.");
      save.mutate({ ...form, id: form.id.trim(), target_vdom: form.target_vdom.trim() }, { onSuccess: () => setSaved(`Regra ${form.id} salva.`) });
    }}>
    <fieldset disabled={save.isPending} className="space-y-3"><div className="grid gap-3 sm:grid-cols-3">
      <Field label="Identificador da regra" value={form.id} onChange={(id) => setForm({ ...form, id })} />
      <label className="block text-sm text-ink-soft">Grupo de destino<select className={`mt-1 ${FIELD_CLASS}`} value={form.target_vdom} onChange={(event) => setForm({ ...form, target_vdom: event.target.value })}><option value="" disabled>Escolha um grupo</option>{[...new Set([...(profiles.data ?? []).map((profile) => profile.vdom), ...(form.target_vdom ? [form.target_vdom] : [])])].sort((a, b) => a.localeCompare(b)).map((vdom) => <option key={vdom} value={vdom}>{vdom}</option>)}</select></label>
      <Field label="Prioridade" type="number" value={String(form.priority)} onChange={(value) => setForm({ ...form, priority: Number(value) })} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.enabled} onChange={(event) => setForm({ ...form, enabled: event.target.checked })} />Regra ativa</label>{form.conditions.map((value, index) => <div key={index} className="grid gap-3 rounded-sm border border-line bg-canvas p-3 sm:grid-cols-3">
      <label className="text-sm">Campo da condição {index + 1}<select className={`mt-1 ${FIELD_CLASS}`} value={value.field} onChange={(event) => { const field = event.target.value as Condition["field"]; condition(index, { field, op: field === "host_tag" ? "has_tag" : value.op === "has_tag" ? "contains" : value.op, value: field === "host_tag" ? "" : value.value }); }}>{Object.entries(FIELDS).map(([field, label]) => <option key={field} value={field}>{label}</option>)}</select></label>
      <label className="text-sm">Operador da condição {index + 1}<select className={`mt-1 ${FIELD_CLASS}`} value={value.op} onChange={(event) => { const op = event.target.value as Condition["op"]; condition(index, { op, value: op === "in" ? typeof value.value === "string" ? lines(value.value) : value.value : Array.isArray(value.value) ? value.value.join("\n") : value.value }); }}>{value.field === "host_tag" ? <option value="has_tag">Possui tag</option> : <><option value="equals">Igual a</option><option value="contains">Contém</option><option value="in">Em lista</option></>}</select></label>
      <label className="text-sm">Valor da condição {index + 1}<textarea className={`mt-1 ${FIELD_CLASS}`} rows={2} value={Array.isArray(value.value) ? value.value.join("\n") : value.value} onChange={(event) => condition(index, { value: value.op === "in" ? event.target.value.split(/\r?\n/) : event.target.value })} /></label>
      <Button size="sm" onClick={() => setForm((current) => ({ ...current, conditions: current.conditions.filter((_, at) => at !== index) }))}>Remover condição {index + 1}</Button></div>)}<Button onClick={() => setForm((current) => ({ ...current, conditions: [...current.conditions, { field: "os", op: "contains", value: "" }] }))}>Adicionar condição</Button>
    </fieldset>{endpoints.data ? (
      <InfoNotice>Dispositivos que atendem à regra isolada <strong>{preview.length}</strong>. Regras anteriores podem ter prioridade. O agente confirma o grupo.</InfoNotice>
    ) : null}{error || save.isError ? <p role="alert" className="text-sm text-danger">{error || "Não foi possível salvar a regra. Confira os valores e tente de novo."}</p> : null}{saved ? <p role="status" className="text-sm text-rsm-green">{saved}</p> : null}<Button type="submit" variant="primary" disabled={save.isPending}>Salvar regra</Button></form></Card> : null}
    {isAdmin && deleting ? <ConfirmDialog title="Excluir regra" message={`Excluir ${deleting.id} recalcula o grupo das máquinas correspondentes.`} confirm="Confirmar exclusão da regra" pending={remove.isPending} error={remove.isError} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })} /> : null}
  </div>;
}
