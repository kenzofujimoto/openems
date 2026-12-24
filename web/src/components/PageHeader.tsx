import { t } from "@/lib/messages";
import type { ReactNode } from "react";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 wrap-anywhere">
        <h1 className="text-[23px] leading-tight font-semibold tracking-[-0.4px] text-ink">{title}</h1>
        {description ? <div className="mt-1 text-[13px] leading-relaxed text-ink-muted">{description}</div> : null}
      </div>
      {actions}
    </div>
  );
}

export function InfoNotice({ children }: { children: ReactNode }) {
  return <div className="border border-line border-l-[3px] border-l-accent bg-surface px-4 py-3 text-sm leading-relaxed text-ink">{children}</div>;
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-l-[3px] border-danger bg-danger-soft px-4 py-3 text-sm text-danger">
      <span>{message}</span>
      <button type="button" onClick={onRetry} className="font-medium underline underline-offset-2">{t("Tentar de novo")}</button>
    </div>
  );
}
