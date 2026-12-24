import { t } from "@/lib/messages";
import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useIsAdmin } from "@/lib/queries";
import type { Endpoint } from "@/lib/schemas";
import { UninstallSection } from "./UninstallSection";
import { EndpointInventory } from "./EndpointInventory";
import { EndpointActions } from "./EndpointActions";
import { EndpointSummary } from "./EndpointSummary";

export function EndpointSheet({ endpoint, onClose, readOnly }: { endpoint: Endpoint | null; onClose: () => void; readOnly: boolean }) {
  const canManage = useIsAdmin() && !readOnly;
  return (
    <Dialog.Root open={endpoint !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-35 bg-rsm-navy/40" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-40 flex w-full max-w-lg flex-col border-l border-line bg-surface shadow-xl outline-none">
          {endpoint ? (
            <>
              <header className="flex items-start justify-between gap-4 bg-brand px-4 py-3 text-white">
                <div className="min-w-0">
                  <Dialog.Title className="truncate text-base font-semibold">{endpoint.hostname || endpoint.devid}</Dialog.Title>
                  <Dialog.Description className="mt-0.5 truncate text-xs text-white">{endpoint.devid}</Dialog.Description>
                  <Link to="/endpoints/$devid" params={{ devid: endpoint.devid }} className="mt-1 inline-block text-sm font-medium underline underline-offset-2">{t("Abrir ficha completa")}</Link>
                </div>
                <Dialog.Close aria-label={t("Fechar")} className="rounded-sm p-1.5 hover:bg-accent-hover">
                  <X aria-hidden="true" className="size-5" />
                </Dialog.Close>
              </header>
              <div className="flex-1 overflow-y-auto p-4">
                <EndpointSummary endpoint={endpoint} />
                <EndpointInventory key={`inventory:${endpoint.devid}`} devid={endpoint.devid} />
                {readOnly ? <p role="alert" className="text-sm text-warning">{t("Dados desatualizados. Atualize a lista para gerenciar este dispositivo.")}</p> : null}
                {canManage ? <EndpointActions key={`access:${endpoint.devid}`} devid={endpoint.devid} /> : null}
                {/* Keyed by machine: a code shown for one device never carries over to another. */}
                {canManage ? <UninstallSection key={endpoint.devid} devid={endpoint.devid} /> : null}
              </div>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
