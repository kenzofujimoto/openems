import { t } from "@/lib/messages";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PolicyTabsProps {
  labels: readonly string[];
  children: ReactNode[];
}

export function PolicyTabs({ labels, children }: PolicyTabsProps) {
  const id = useId();
  const [selected, setSelected] = useState(0);

  return (
    <div className="min-w-0 rounded-sm border border-line bg-surface">
      <div role="tablist" aria-label={t("Seções da política")} className="flex gap-1 overflow-x-auto border-b border-line px-1 sm:px-3">
        {labels.map((label, index) => (
          <button
            key={label}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={index === selected}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={index === selected ? 0 : -1}
            className={cn(
              "shrink-0 border-b-[3px] px-2 py-2.5 text-sm hover:bg-canvas focus-visible:-outline-offset-2 sm:px-4",
              index === selected ? "border-accent font-semibold text-rsm-blue-dark" : "border-transparent text-ink-soft",
            )}
            onClick={() => setSelected(index)}
            onKeyDown={(event) => {
              let next: number;
              switch (event.key) {
                case "Home": next = 0; break;
                case "End": next = labels.length - 1; break;
                case "ArrowRight": next = (index + 1) % labels.length; break;
                case "ArrowLeft": next = (index + labels.length - 1) % labels.length; break;
                default: return;
              }
              event.preventDefault();
              setSelected(next);
              document.getElementById(`${id}-tab-${next}`)?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {labels.map((label, index) => (
        <div
          key={label}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== selected}
        >
          {children[index]}
        </div>
      ))}
    </div>
  );
}
