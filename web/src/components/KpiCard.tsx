import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/cn";
import type { Delta } from "@/lib/format";

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  delta?: Delta;
  caption?: string;
  invertTone?: boolean;
  positive?: boolean;
  target?: { to: string; search?: Record<string, string> };
}

export function KpiCard({ label, value, icon: Icon, delta, caption, invertTone = false, positive, target }: KpiCardProps) {
  const labelId = useId();
  const good = delta && delta.tone !== "flat" ? (delta.tone === "up") !== invertTone : null;
  const content = (
    <>
      <span className={cn("hidden w-12 shrink-0 place-items-center text-white sm:grid xl:w-[54px]", positive ? "bg-accent" : "bg-tile")}>
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col justify-center gap-0.5 px-3 py-2">
        <span id={labelId} className="text-xs text-ink-soft">{label}</span>
        <span className="flex flex-wrap items-center gap-x-2">
          <span className={cn("text-lg font-semibold tabular-nums", positive && "text-rsm-green")}>{value}</span>
          {delta ? (
            <span data-tone={delta.tone} data-good={good === null ? "neutral" : String(good)} title={caption}
              className={cn("inline-flex items-center text-xs font-medium", good === null && "text-ink-muted",
                good === true && "text-rsm-green", good === false && "text-danger")}>
              {delta.tone === "up" ? <ArrowUpRight aria-hidden="true" className="size-3.5" /> : null}
              {delta.tone === "down" ? <ArrowDownRight aria-hidden="true" className="size-3.5" /> : null}
              {delta.text}
            </span>
          ) : null}
        </span>
        {delta && caption ? <span className="text-[11px] text-ink-muted">{caption}</span> : null}
      </span>
    </>
  );
  return (
    <section role="group" aria-labelledby={labelId}
      className={cn("min-w-0 overflow-hidden rounded-card border border-line bg-surface", target && "hover:border-accent hover:bg-rsm-blue-soft")}>
      {target ? <Link {...target} className="flex h-full focus-visible:-outline-offset-2">{content}</Link> : <div className="flex h-full">{content}</div>}
    </section>
  );
}
