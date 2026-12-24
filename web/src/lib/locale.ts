import { useSyncExternalStore } from "react";

export type Language = "en" | "pt-BR";
const STORAGE_KEY = "openems-locale";
const listeners = new Set<() => void>();

export function initialLocale(saved: string | null, configured: string | undefined): Language {
  if (saved === "en" || saved === "pt-BR") return saved;
  return configured === "pt-BR" ? "pt-BR" : "en";
}

function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Private browsing can disable storage. The current tab still supports switching.
    return null;
  }
}

let language = initialLocale(readPreference(), import.meta.env.VITE_DEFAULT_LOCALE);
let storageError = false;
export const getLocale = () => language;

export function setLang(next: Language) {
  language = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
    storageError = false;
  } catch {
    storageError = true;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLocale() {
  const lang = useSyncExternalStore(subscribe, getLocale);
  return { lang, setLang, storageError };
}
