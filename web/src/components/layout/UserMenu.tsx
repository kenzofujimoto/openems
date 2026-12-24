import { t } from "@/lib/messages";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut } from "lucide-react";
import type { Session } from "@/lib/schemas";
import { useLogout } from "@/lib/queries";

const ROLE_LABEL: Record<Session["role"], string> = {
  get viewer() { return t("Leitor"); },
  get admin() { return t("Administrador"); },
  get superadmin() { return t("Superadministrador"); },
};

export function UserMenu({ session }: { session: Session }) {
  const logout = useLogout();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`${session.username} · ${ROLE_LABEL[session.role]}`}
        className="flex items-center gap-2 rounded-sm p-1 text-left hover:bg-rsm-blue-soft data-[state=open]:bg-rsm-blue-soft"
      >
        <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-rsm-blue-soft text-xs font-semibold text-rsm-blue-dark uppercase">
          {session.username.slice(0, 2)}
        </span>
        <span className="hidden max-w-44 truncate text-sm sm:block">{session.username}</span>
        <ChevronDown aria-hidden="true" className="hidden size-4 sm:block" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-40 min-w-48 rounded-sm border border-line bg-surface p-1 shadow-lg">
          <DropdownMenu.Label className="max-w-64 border-b border-line px-2.5 py-2 text-xs text-ink-muted">
            <span className="block text-sm font-medium text-ink wrap-anywhere">{session.username}</span>
            {ROLE_LABEL[session.role]}
          </DropdownMenu.Label>
          <DropdownMenu.Item
            onSelect={() => logout.mutate()}
            disabled={logout.isPending}
            className="flex cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-sm text-ink outline-none data-[highlighted]:bg-rsm-blue-soft"
          >
            <LogOut aria-hidden="true" className="size-4" />
            {t("Sair")}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
