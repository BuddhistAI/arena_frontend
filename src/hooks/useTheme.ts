import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";

export const THEMES: readonly Theme[] = ["system", "light", "dark"];

const THEME_STORAGE_KEY = "app-theme";

const readSaved = (): Theme => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
  } catch {
    return "system";
  }
};

// One MediaQueryList, so its listener can be removed again.
const deviceDark = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;

// One choice for the whole page: the header menu, the phone menu and the
// app root all read and change the same value, and it is applied here once.
let current: Theme = readSaved();
const listeners = new Set<() => void>();

const resolve = (theme: Theme): "light" | "dark" =>
  theme === "system" ? (deviceDark?.matches ? "dark" : "light") : theme;

const apply = () => {
  const root = window.document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolve(current));
};

// Before the first paint: no light flash for someone who chose Dark.
apply();

const change = (next: Theme) => {
  current = next;
  apply();
  listeners.forEach((listener) => listener());
};

// A change made in another tab of the site.
const onStorage = (event: StorageEvent) => {
  if (event.key === THEME_STORAGE_KEY) change(readSaved());
};
// The device switched between light and dark: this matters only for "system".
const onDevice = () => {
  if (current === "system") change("system");
};

const subscribe = (listener: () => void) => {
  if (!listeners.size) {
    window.addEventListener("storage", onStorage);
    deviceDark?.addEventListener("change", onDevice);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener("storage", onStorage);
      deviceDark?.removeEventListener("change", onDevice);
    }
  };
};
const snapshot = () => current;

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, snapshot, snapshot);
  const setTheme = (next: Theme) => {
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* private mode: keep it for this visit */ }
    change(next);
  };
  return { theme, setTheme };
};
