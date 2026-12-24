import { t } from "@/lib/messages";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  type RouterHistory,
} from "@tanstack/react-router";
import { useLocale } from "@/lib/locale";
import { useEffect, useState } from "react";
import { Breadcrumb, MobileNavigation, Sidebar } from "@/components/layout/Sidebar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { UserMenu } from "@/components/layout/UserMenu";
import { ErrorNotice } from "@/components/PageHeader";
import { LoginPage } from "@/features/auth/LoginPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { EndpointDetailPage } from "@/features/endpoints/EndpointDetailPage";
import { EndpointsPage } from "@/features/endpoints/EndpointsPage";
import { LocationsPage } from "@/features/locations/LocationsPage";
import { ApplicationsPage, UsbPage } from "@/features/policies/ControlsPages";
import { EventsPage, AuditPage } from "@/features/management/RecordsPages";
import { GroupsPage } from "@/features/management/GroupsPage";
import { SettingsPage } from "@/features/management/SettingsPage";
import { WebFilterPage } from "@/features/webfilter/WebFilterPage";
import { apiFailureMessage } from "@/lib/api";
import { usePanelSession } from "@/lib/queries";

function Shell() {
  const { session, expired, dismissExpiry } = usePanelSession();
  const account = session.data;
  const { lang, setLang, storageError } = useLocale();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = "OpenEMS · " + t("Gerenciamento de dispositivos");
  }, [lang]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header aria-label="OpenEMS" className="sticky top-0 z-30 flex h-[49px] items-center justify-between gap-2 border-b border-line bg-surface px-2 text-ink sm:px-5">
        <div className="flex items-center gap-1 sm:gap-2">
          {account && <MobileNavigation />}
          <img className="pulse-mark" src={`${import.meta.env.BASE_URL}brand/pulse.svg`} width="32" height="32" alt="" />
          <strong className="hidden font-display text-2xl font-bold tracking-tight min-[380px]:inline">OpenEMS</strong>
          <span className="ml-1 hidden border-l border-line pl-3 text-sm text-ink-muted lg:block">{t("Gerenciamento de dispositivos")}</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-3">
          {import.meta.env.MODE === "mock" && (
            <span className="rounded-sm border border-line bg-rsm-blue-soft px-1 py-1 text-xs font-semibold sm:px-2">
              <span className="hidden sm:inline">{t("Simulação local")}</span><span className="sm:hidden">Demo</span>
            </span>
          )}
          <select
            aria-label={t("Idioma")}
            value={lang}
            onChange={(event) => setLang(event.target.value === "pt-BR" ? "pt-BR" : "en")}
            className="h-8 max-w-16 rounded-sm border border-control bg-surface px-1 text-xs text-ink sm:max-w-none"
          >
            <option lang="en" value="en">English</option>
            <option lang="pt-BR" value="pt-BR">Português (BR)</option>
          </select>
          {storageError && <span role="status" className="absolute top-full right-2 border border-line bg-surface p-2 text-xs text-ink">{t("Preferência de idioma válida nesta sessão.")}</span>}
          <ThemeToggle />
          {account && <UserMenu session={account} />}
        </div>
      </header>
      <div className="flex flex-1">
        {account && <Sidebar />}
        <main className="min-w-0 flex-1 p-2.5 md:p-3 lg:px-[19px] lg:pt-[15px] lg:pb-5">
          {session.isPending ? (
            <p role="status" className="mt-24 text-center text-sm text-ink-muted">{t("Carregando…")}</p>
          ) : session.isError && !account ? (
            <div className="mx-auto mt-24 max-w-md">
              <ErrorNotice message={apiFailureMessage(session.error)} onRetry={() => void session.refetch()} />
            </div>
          ) : account ? (
            <>
              {session.isError && <ErrorNotice message={apiFailureMessage(session.error)} onRetry={() => void session.refetch()} />}
              <Breadcrumb />
              <Outlet />
            </>
          ) : <LoginPage expired={expired} onAttempt={dismissExpiry} />}
        </main>
      </div>
    </div>
  );
}

function buildRouter(history?: RouterHistory) {
  const root = createRootRoute({ component: Shell });
  const tree = root.addChildren([
    createRoute({ getParentRoute: () => root, path: "/", component: DashboardPage }),
    createRoute({ getParentRoute: () => root, path: "/endpoints", component: EndpointsPage }),
    createRoute({ getParentRoute: () => root, path: "/endpoints/$devid", component: EndpointDetailPage }),
    createRoute({ getParentRoute: () => root, path: "/events", component: EventsPage }),
    createRoute({ getParentRoute: () => root, path: "/policies/web", component: WebFilterPage }),
    createRoute({ getParentRoute: () => root, path: "/policies/apps", component: ApplicationsPage }),
    createRoute({ getParentRoute: () => root, path: "/policies/usb", component: UsbPage }),
    createRoute({ getParentRoute: () => root, path: "/policies/locations", component: LocationsPage }),
    createRoute({ getParentRoute: () => root, path: "/groups", component: GroupsPage }),
    createRoute({ getParentRoute: () => root, path: "/audit", component: AuditPage }),
    createRoute({ getParentRoute: () => root, path: "/settings", component: SettingsPage }),
  ]);
  // Production is served under /panel/; tests drive a memory history at "/".
  return createRouter({ routeTree: tree, history, basepath: history ? "/" : import.meta.env.BASE_URL });
}

export function App({ queryClient, history }: { queryClient: QueryClient; history?: RouterHistory }) {
  const [router] = useState(() => buildRouter(history));
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
