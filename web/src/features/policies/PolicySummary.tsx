import { t } from "@/lib/messages";
import { AppWindow, CircleCheck, CircleAlert, Clock, Globe, Layers, Monitor, Usb, type LucideIcon } from "lucide-react";
import type { PolicyBody, Profile } from "@/lib/management";
import type { Endpoint } from "@/lib/schemas";
import { policyStatus } from "@/lib/status";

function metric(section: string, body: PolicyBody) {
  const settings = body[section] as Record<string, unknown> | undefined;
  const count = (value: unknown) => Array.isArray(value) ? value.length : 0;
  if (section === "usb_control") return { icon: Usb, value: count(settings?.rules), label: t("Regras USB") };
  if (section === "app_control") return { icon: AppWindow, value: count(settings?.blocked) + count(settings?.execution_rules) + count(settings?.network_blocked), label: t("Regras de aplicativos") };
  const ordered = settings?.domain_rules;
  const blocked = Array.isArray(ordered) ? ordered.filter(rule => rule?.action === "block").length : count(settings?.blocked);
  return { icon: Globe, value: blocked, label: blocked === 1 ? t("Site bloqueado") : t("Sites bloqueados") };
}

function Tile({ icon: Icon, value, label, color = "bg-tile" }: { icon: LucideIcon; value: string | number; label: string; color?: string }) {
  return <div className="flex min-w-0 items-stretch overflow-hidden rounded-card border border-line bg-surface">
    <span className={`hidden w-12 shrink-0 items-center justify-center text-white sm:flex lg:w-14 ${color}`}><Icon aria-hidden size={23} strokeWidth={1.7} /></span>
    <div className="min-w-0 px-3 py-2"><strong className="block text-lg leading-6 font-semibold">{value}</strong>
      <span className="block text-xs text-ink-soft">{label}</span></div>
  </div>;
}

export function confirmedFor(member: Endpoint, profile: Pick<Profile, "vdom" | "digest" | "version">) {
  return member.desired_profile?.digest === profile.digest && member.desired_profile.version === profile.version
    && member.desired_profile.vdom === profile.vdom && policyStatus(member) === "applied";
}

export function PolicySummary({ profile, members, section, verified }: {
  profile?: Profile; members: Endpoint[]; section: string; verified: boolean;
}) {
  const total = members.length;
  const online = members.filter(member => member.online).length;
  const errors = members.some(member => member.last_error);
  const confirmed = members.filter(member => profile && confirmedFor(member, profile)).length;
  const applied = total > 0 && confirmed === total && verified;
  const state = !verified ? t("Sem dados") : !total ? t("Sem dispositivos") : !profile ? t("Rascunho") : errors ? t("Com erro") : applied ? t("Aplicada") : t("Pendente");
  return <>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3" aria-label={t("Política publicada")}>
      <Tile icon={Monitor} value={verified ? `${online} ${t("de")} ${total}` : "—"} label={t("Dispositivos online")} />
      <Tile {...metric(section, profile?.body ?? {})} />
      <Tile icon={Layers} value={profile ? `v${profile.version}` : "—"} label={t("Versão publicada")} />
      <Tile icon={applied ? CircleCheck : errors ? CircleAlert : Clock} value={state}
        label={verified ? `${confirmed} ${t("de")} ${total} ${confirmed === 1 ? t("confirmou") : t("confirmaram")}` : t("Confirmação indisponível")}
        color={applied ? "bg-brand" : errors ? "bg-[#a23d35]" : "bg-tile"} />
    </div>
  </>;
}
