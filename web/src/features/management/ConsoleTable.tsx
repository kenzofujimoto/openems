import { t } from "@/lib/messages";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { FIELD_CLASS } from "@/features/locations/LocationDialog";

export function TableTools({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 bg-toolbar px-3 py-2 text-white">{children}</div>;
}

interface TableSearchProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

export function TableSearch({ label, placeholder, value, onChange }: TableSearchProps) {
  return (
    <label className="relative min-w-0 flex-auto basis-52 sm:max-w-sm">
      <span className="sr-only">{label}</span>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-muted" />
      <input type="search" className={`${FIELD_CLASS} pl-8`} placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

interface ConsoleTableProps {
  caption: string;
  columns: string[];
  children: ReactNode;
}

export function ConsoleTable({ caption, columns, children }: ConsoleTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-y border-line bg-canvas text-ink-soft">
          <tr>{columns.map((label) => <th scope="col" key={label} className="px-4 py-2.5 font-semibold whitespace-nowrap">{label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line [&_td]:px-4 [&_td]:py-2.5 [&_tr:hover]:bg-rsm-blue-soft">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function TableCount({ shown, total, noun }: { shown: number; total: number; noun: string }) {
  return <p aria-live="polite" className="border-t border-line px-4 py-2.5 text-xs tabular-nums text-ink-muted">{shown} {t("de")} {total} {noun}</p>;
}
