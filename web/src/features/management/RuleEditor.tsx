import * as Dialog from "@radix-ui/react-dialog";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FIELD_CLASS } from "@/features/locations/LocationDialog";
import { apiFailureMessage } from "@/lib/api";
import { useSaveAssignmentRule, type AssignmentRule, type Condition } from "@/lib/management";
import type { Endpoint } from "@/lib/schemas";
import { fields, operators, previewRule } from "./assignmentRule";

interface ConditionRowProps {
  item: Condition;
  index: number;
  update: (condition: Condition) => void;
  remove: () => void;
}

function ConditionRow({ item, index, update, remove }: ConditionRowProps) {
  const number = index + 1;
  const list = item.op === "in";
  const input = Array.isArray(item.value) ? item.value.join("\n") : item.value;
  function changeField(field: Condition["field"]) {
    if (field === "host_tag") return update({ field, op: "has_tag", value: "" });
    const op = item.op === "has_tag" || item.op === "starts_with" ? "contains" : item.op;
    update({ ...item, field, op });
  }

  return <div className="grid min-w-0 items-start gap-2 sm:grid-cols-[2rem_1fr_1fr_1.25fr_auto]">
    <span className="font-semibold sm:pt-2">{index ? "E" : "Se"}</span>
    <select aria-label={`Campo da condição ${number}`} className={FIELD_CLASS} value={item.field}
      onChange={event => changeField(event.target.value as Condition["field"])}>
      {Object.entries(fields).map(([field, label]) => <option key={field} value={field}>{label}</option>)}
    </select>
    <select aria-label={`Operador da condição ${number}`} className={FIELD_CLASS} value={item.op}
      onChange={event => {
        const op = event.target.value as Condition["op"];
        update({ ...item, op, value: op === "in" ? input.split(/\r?\n/) : input.split("\n")[0] ?? "" });
      }}>
      {Object.entries(operators).filter(([op]) =>
        item.field === "host_tag" ? op === "has_tag" : op !== "has_tag" && (op !== "starts_with" || item.field === "hostname")
      ).map(([op, label]) => <option key={op} value={op}>{label}</option>)}
    </select>
    {list ? <label className="min-w-0 text-xs text-ink-muted">
      <textarea aria-label={`Valor da condição ${number}`} className={FIELD_CLASS} value={input} rows={3}
        onChange={event => update({ ...item, value: event.target.value.split(/\r?\n/) })} />
      Um valor por linha
    </label> : <input aria-label={`Valor da condição ${number}`} className={FIELD_CLASS} value={input}
      placeholder={item.op === "starts_with" ? "Ex. FIN-" : "Valor"} maxLength={512}
      onChange={event => update({ ...item, value: event.target.value })} />}
    <Button variant="ghost" size="sm" aria-label={`Remover condição ${number}`} onClick={remove}>
      <Trash2 aria-hidden className="size-4" /><span className="sm:hidden">Remover condição</span>
    </Button>
  </div>;
}

interface RuleEditorProps {
  initial: AssignmentRule;
  creating: boolean;
  rules: AssignmentRule[];
  devices: Endpoint[];
  groups: string[];
  available: boolean;
  onClose: () => void;
  onSaved: (id: string) => void;
}

export function RuleEditor({ initial, creating, rules, devices, groups, available, onClose, onSaved }: RuleEditorProps) {
  const save = useSaveAssignmentRule();
  const [form, setForm] = useState(initial);
  const [confirmed, setConfirmed] = useState(false);
  const global = !form.conditions.length;
  const id = creating ? form.id.trim() : initial.id;
  const duplicate = creating && rules.some(rule => rule.id === id);
  const validPriority = Number.isInteger(form.priority) && form.priority >= 0 && form.priority <= 1_000_000;
  const tied = form.enabled && rules.some(rule => rule.enabled && rule.id !== id && rule.priority === form.priority);
  const destinations = [...new Set([...groups, initial.target_vdom].filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const validConditions = form.conditions.every(({ value }) => {
    const values = Array.isArray(value) ? value : [value];
    return values.length > 0 && values.length <= 256 && values.every(entry => entry.trim() && entry.length <= 512);
  });
  const ready = available && !!id && !duplicate && validPriority && validConditions && destinations.includes(form.target_vdom);
  const canSave = ready && (!global || confirmed) && !save.isPending;
  const preview = ready ? previewRule({ ...form, id }, rules, devices) : null;

  function changeConditions(conditions: Condition[]) {
    setConfirmed(false);
    setForm({ ...form, conditions });
  }

  return <Dialog.Root open onOpenChange={open => { if (!open && !save.isPending) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-rsm-navy/50" />
      <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card border border-line bg-surface p-4 text-sm text-ink shadow-xl">
        <Dialog.Title className="text-lg font-semibold">{creating ? "Nova regra" : "Editar regra"}</Dialog.Title>
        <Dialog.Description className="mt-1 text-ink-soft">A máquina precisa atender a todas as condições.</Dialog.Description>
        <form className="mt-4 space-y-4" onSubmit={event => {
          event.preventDefault();
          if (canSave) save.mutate({ ...form, id }, { onSuccess: () => onSaved(id) });
        }}>
          <fieldset disabled={save.isPending} className="min-w-0 space-y-3">
            {form.conditions.map((item, index) => (
              <ConditionRow key={index} item={item} index={index}
                update={updated => changeConditions(form.conditions.map((condition, i) => i === index ? updated : condition))}
                remove={() => changeConditions(form.conditions.filter((_, i) => i !== index))} />
            ))}
            {global ? <div className="space-y-2 rounded-sm bg-warning-soft p-3 text-warning">
              <p role="alert">Sem condições, esta regra pode atingir todas as máquinas, inclusive as cadastradas no futuro.</p>
              <label className="flex items-center gap-2"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />
                Confirmo a regra global
              </label>
            </div> : null}
            <Button size="sm" disabled={form.conditions.length >= 32}
              onClick={() => changeConditions([...form.conditions, { field: "os", op: "contains", value: "" }])}>
              <Plus aria-hidden className="size-4" />Adicionar condição
            </Button>
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <span className="font-semibold">Então</span>
              <label className="flex min-w-0 grow flex-wrap items-center gap-2">
                <span>Mover para o grupo</span>
                <select aria-label="Grupo de destino" className={`${FIELD_CLASS} flex-1 basis-44`} value={form.target_vdom}
                  onChange={event => { setConfirmed(false); setForm({ ...form, target_vdom: event.target.value }); }}>
                  <option value="" disabled>Escolha um grupo</option>
                  {destinations.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.enabled} onChange={event => { setConfirmed(false); setForm({ ...form, enabled: event.target.checked }); }} />
              Regra ativa
            </label>
            <details>
              <summary className="cursor-pointer font-medium text-rsm-blue-dark">Opções avançadas</summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-[2fr_1fr]">
                <label>Identificador da regra
                  <input className={FIELD_CLASS} value={form.id} disabled={!creating} maxLength={128}
                    onChange={event => setForm({ ...form, id: event.target.value })} />
                </label>
                <label>Prioridade
                  <input type="number" className={FIELD_CLASS} min={0} max={1_000_000} value={Number.isNaN(form.priority) ? "" : form.priority}
                    onChange={event => { setConfirmed(false); setForm({ ...form, priority: event.target.valueAsNumber }); }} />
                </label>
              </div>
              <p className="mt-1 text-xs text-ink-muted">O menor número vence. Atribuições manuais usam prioridade 1.</p>
            </details>
            {!id || duplicate ? <p role="alert" className="text-danger">{duplicate ? "Este identificador já existe. Escolha outro nas opções avançadas." : "Informe o identificador nas opções avançadas."}</p> : null}
            {!validPriority ? <p role="alert" className="text-danger">Use uma prioridade inteira entre 0 e 1000000.</p> : null}
            {tied ? <p className="text-warning">Há outra regra com a mesma prioridade. A ordem entre elas pode variar. Escolha outra prioridade para evitar o empate.</p> : null}
          </fieldset>
          <section aria-label="Prévia" aria-live="polite" className="space-y-1 rounded-sm border border-line bg-canvas p-3">
            <h3 className="font-semibold">Prévia</h3>
            {!available ? <p role="alert">Dados indisponíveis. Feche o editor e atualize os dados antes de salvar.</p> : preview ? <>
              <p>{preview.matched} {preview.matched === 1 ? "correspondência" : "correspondências"} · {preview.changes.length} {preview.changes.length === 1 ? "mudança de grupo" : "mudanças de grupo"}</p>
              {preview.changes.length ? <ul className="max-h-28 overflow-auto text-xs wrap-anywhere">
                {preview.changes.map(({ name, from, to }, index) => <li key={index}>{name} · {from || "Sem grupo"} → {to || "Sem grupo"}</li>)}
              </ul> : null}
              <p className="text-xs text-ink-muted">Estimativa para máquinas registradas, considerando as regras ativas por prioridade. O agente confirma a aplicação.</p>
            </> : <p className="text-ink-muted">{validConditions ? "Escolha o destino e confira as opções avançadas." : "Preencha todas as condições. Use até 256 valores por lista, com até 512 caracteres cada."}</p>}
          </section>
          {save.isError ? <p role="alert" className="text-danger">Não foi possível salvar a regra. {apiFailureMessage(save.error)} Tente de novo.</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button disabled={save.isPending} onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="primary" disabled={!canSave}>{save.isPending ? "Salvando…" : "Salvar regra"}</Button>
          </div>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
