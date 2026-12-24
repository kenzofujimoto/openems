import { t } from "@/lib/messages";
import * as Dialog from "@radix-ui/react-dialog";
import { Link, useRouterState } from "@tanstack/react-router";
import { Activity, ChevronDown, LayoutDashboard, Menu, Monitor, ScrollText, Settings, ShieldCheck, Users, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useEndpoints } from "@/lib/queries";
import { summarize } from "@/lib/status";

const overview = [
  { to: "/", get label() { return t("Visão geral"); }, icon: LayoutDashboard },
  { to: "/endpoints", get label() { return t("Dispositivos"); }, icon: Monitor },
];

const policies = [
  { to: "/policies/web", get label() { return t("Filtro web"); } },
  { to: "/policies/apps", get label() { return t("Aplicativos"); } },
  { to: "/policies/usb", label: "USB" },
  { to: "/policies/locations", get label() { return t("Locais de rede"); } },
];

const management = [
  { to: "/groups", get label() { return t("Grupos"); }, icon: Users },
  { to: "/events", get label() { return t("Eventos"); }, icon: Activity },
  { to: "/audit", get label() { return t("Auditoria"); }, icon: ScrollText },
  { to: "/settings", get label() { return t("Configurações"); }, icon: Settings },
];

const items = [...overview, ...management];

export function Breadcrumb() {
  const route = useRouterState({ select: (state): string => state.matches.at(-1)?.routeId ?? "" });
  const policy = policies.find((item) => item.to === route);
  const section = items.find((item) => item.to === route);
  const path = route === "/endpoints/$devid" ? t("Dispositivos / Ficha completa")
    : policy ? `${t("Políticas /")} ${policy.label}`
    : section ? `Console / ${section.label}` : null;
  return path ? <p className="mb-1.5 text-xs text-ink-muted">{path}</p> : null;
}

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const [expanded, setExpanded] = useState(true);
  const policyId = useId();
  const inPolicies = useRouterState({ select: (state): boolean => state.matches.at(-1)?.routeId.startsWith("/policies/") ?? false });
  const row = "flex min-h-10 w-full items-center gap-3 px-4 hover:bg-rsm-blue-soft focus-visible:-outline-offset-2";
  const link = cn(row, "aria-[current=page]:bg-nav-active aria-[current=page]:font-semibold aria-[current=page]:text-white");
  function topLevel({ to, label, icon: Icon }: (typeof items)[number]) {
    return (
      <li key={to}>
        <Link to={to} activeOptions={{ exact: to === "/", includeSearch: false }} onClick={onNavigate} className={cn(link, "font-medium")}>
          <Icon aria-hidden="true" className="size-[17px]" />
          {label}
        </Link>
      </li>
    );
  }
  return (
    <nav aria-label={onNavigate ? t("Navegação móvel") : t("Principal")} className="py-2 text-sm">
      <ul>
        {overview.map(topLevel)}
        <li>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={policyId}
            onClick={() => setExpanded(!expanded)}
            className={cn(row, inPolicies ? "bg-rsm-blue-soft font-semibold text-rsm-blue-dark" : "font-medium")}
          >
            <ShieldCheck aria-hidden="true" className="size-[17px]" />
            {t("Políticas")}
            <ChevronDown aria-hidden="true" className={cn("ml-auto size-4", !expanded && "-rotate-90")} />
          </button>
          <ul id={policyId} hidden={!expanded}>
            {policies.map(({ to, label }) => (
              <li key={to}>
                <Link to={to} onClick={onNavigate} className={cn(link, "pl-[45px] text-[13px]")}>{label}</Link>
              </li>
            ))}
          </ul>
        </li>
        {management.map(topLevel)}
      </ul>
    </nav>
  );
}

function Coverage() {
  const { data } = useEndpoints();
  if (!data?.length) return null;
  const { applied, total } = summarize(data);
  const percent = Math.round((applied / total) * 100);
  return (
    <footer className="mt-auto border-t border-line p-4 text-xs text-ink-muted">
      <div className="flex items-center justify-between gap-1 font-medium text-ink-soft">
        <span>{t("Cobertura de política")}</span>
        <span>{percent}%</span>
      </div>
      <progress aria-label={t("Cobertura de política")} value={applied} max={total} className="my-2 block h-1 w-full" />
      <p>{applied} {t("de")} {total} {applied === 1 ? t("confirmou") : t("confirmaram")} {t("a política")}</p>
    </footer>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-[49px] hidden h-[calc(100dvh-49px)] w-[200px] shrink-0 flex-col overflow-y-auto border-r border-line bg-surface md:flex lg:w-[222px]">
      <Navigation />
      <Coverage />
    </aside>
  );
}

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="grid size-9 place-items-center rounded-sm hover:bg-rsm-blue-soft md:hidden" aria-label={t("Abrir navegação")}>
          <Menu aria-hidden="true" className="size-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-rsm-navy/40" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[90vw] overflow-y-auto border-r border-line bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-2">
            <Dialog.Title className="font-semibold">{t("Navegação")}</Dialog.Title>
            <Dialog.Close asChild>
              <Button size="sm" variant="ghost" aria-label={t("Fechar navegação")}><X aria-hidden="true" className="size-5" /></Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{t("Selecione uma seção do painel.")}</Dialog.Description>
          <Navigation onNavigate={() => setOpen(false)} />
          <Coverage />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
