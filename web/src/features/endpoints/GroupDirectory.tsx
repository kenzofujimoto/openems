import { Folder, FolderOpen, Network } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface GroupDirectoryProps {
  groups: [string, number][];
  total: number;
  current: string | null;
  onSelect: (group: string | null) => void;
}

export function GroupDirectory({ groups, total, current, onSelect }: GroupDirectoryProps) {
  function groupButton(name: string | null, count: number) {
    const active = current === name;
    const Icon = name === null ? Network : active ? FolderOpen : Folder;
    return (
      <button type="button" aria-pressed={active} onClick={() => onSelect(name)}
        className={cn(
          "flex w-full items-center gap-2 px-2 py-2 text-left text-[13px] hover:bg-canvas",
          active && "bg-rsm-blue-soft font-semibold text-rsm-blue-dark hover:bg-rsm-blue-soft",
        )}>
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate" title={name ?? undefined}>{name === null ? "Todos os grupos" : name || "Sem grupo"}</span>
        <span className="text-xs tabular-nums">{formatNumber(count)}</span>
      </button>
    );
  }

  return (
    <nav aria-label="Grupos de dispositivos" className="min-w-0 rounded-card border border-line bg-surface">
      <h2 className="border-b border-line px-3 py-2.5 text-sm font-semibold">Grupos</h2>
      <div className="max-h-40 overflow-y-auto p-1 lg:max-h-[65vh]">
        {groupButton(null, total)}
        <ul className="ml-4 border-l border-line pl-1">
          {groups.map(([group, count]) => <li key={group}>{groupButton(group, count)}</li>)}
        </ul>
      </div>
    </nav>
  );
}
