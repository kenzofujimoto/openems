import { t } from "@/lib/messages";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Preference = { theme: "light" | "dark"; storageError: boolean };

function readPreference(): Preference {
  try {
    return { theme: localStorage.getItem("openems-theme") === "dark" ? "dark" : "light", storageError: false };
  } catch {
    return { theme: "light", storageError: true };
  }
}

export function ThemeToggle() {
  const [{ theme, storageError }, setPreference] = useState(readPreference);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    try {
      localStorage.setItem("openems-theme", next);
      setPreference({ theme: next, storageError: false });
    } catch {
      setPreference({ theme: next, storageError: true });
    }
  }

  const Icon = theme === "light" ? Moon : Sun;
  const label = theme === "light" ? t("Ativar modo escuro") : t("Ativar modo claro");
  return (
    <>
      <button
        type="button"
        className="grid size-9 place-items-center rounded-sm hover:bg-rsm-blue-soft"
        aria-label={label}
        title={label}
        onClick={toggle}
      >
        <Icon aria-hidden="true" className="size-[17px]" />
      </button>
      {storageError && (
        <span role="status" className="absolute top-full right-2 border border-line bg-surface p-2 text-xs text-ink shadow-sm">
          {t("Preferência válida nesta sessão.")}
        </span>
      )}
    </>
  );
}
