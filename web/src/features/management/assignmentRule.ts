import { t } from "@/lib/messages";
import type { AssignmentRule, Condition } from "@/lib/management";
import type { Endpoint } from "@/lib/schemas";

export const fields: Record<Condition["field"], string> = {
  get hostname() { return t("Nome do dispositivo"); },
  get os() { return t("Sistema operacional"); },
  get fctver() { return t("Versão do agente"); },
  get vdom() { return t("Grupo original"); },
  get host_tag() { return t("Tag do dispositivo"); },
};

export const operators: Record<Condition["op"], string> = {
  get starts_with() { return t("começar com"); },
  get equals() { return t("for igual a"); },
  get contains() { return t("contiver"); },
  get in() { return t("estiver na lista"); },
  get has_tag() { return t("estiver presente"); },
};

const summary: Record<Condition["op"], string> = {
  get starts_with() { return t("começa com"); },
  get equals() { return t("igual a"); },
  get contains() { return t("contém"); },
  get in() { return t("em lista"); },
  get has_tag() { return t("presente"); },
};

export function describeConditions(rule: AssignmentRule) {
  return rule.conditions.map(({ field, op, value }) =>
    `${fields[field]} ${summary[op]} ${Array.isArray(value) ? value.join(", ") : value}`
  ).join(` ${t("E")} `) || t("Todas as máquinas");
}

export function newRule(rules: AssignmentRule[]): AssignmentRule {
  const occupied = new Set(rules.map(rule => rule.priority));
  let priority = 100;
  while (occupied.has(priority) && priority < 1_000_000) priority++;
  return {
    id: `rule-${crypto.getRandomValues(new Uint32Array(3)).join("-")}`, priority, enabled: true, target_vdom: "",
    conditions: [{ field: "hostname", op: "starts_with", value: "" }],
  };
}

function matches(endpoint: Endpoint, { field, op, value }: Condition): boolean {
  if (field === "host_tag") return typeof value === "string" && endpoint.host_tags.includes(value);
  const actual = endpoint[field];
  if (op === "in") return Array.isArray(value) && value.includes(actual);
  if (typeof value !== "string") return false;
  if (op === "equals") return actual === value;
  if (op === "starts_with") return field === "hostname" && !!value.trim() && actual.toLowerCase().startsWith(value.toLowerCase());
  return op === "contains" && actual.toLowerCase().includes(value.toLowerCase());
}

export function previewRule(form: AssignmentRule, rules: AssignmentRule[], endpoints: Endpoint[]) {
  // An upsert replaces the old rule. A disabled or narrowed rule can return devices to their original group.
  const active = [...rules.filter(rule => rule.id !== form.id), form]
    .filter(rule => rule.enabled).sort((a, b) => a.priority - b.priority);
  const changes: Array<{ name: string; from: string; to: string }> = [];
  let matched = 0;
  for (const device of endpoints) {
    if (device.status !== "registered") continue;
    const fits = (rule: AssignmentRule) => rule.conditions.every(condition => matches(device, condition));
    if (fits(form)) matched++;
    const target = active.find(fits)?.target_vdom || device.vdom;
    if (target !== device.effective_vdom) {
      changes.push({ name: device.hostname || device.devid, from: device.effective_vdom, to: target });
    }
  }
  return { matched, changes };
}
