import { create } from "zustand";

// Light / dark theme. The user picks "light", "dark" or "system" (follow the
// device); the choice is kept per device in localStorage. index.html applies
// the same logic before the first paint so the page never flashes the wrong
// theme; this store keeps it in sync afterwards.
export const THEME_KEY = "finview-theme";
const PREFERENCES = ["light", "dark", "system"];
const THEME_COLORS = { light: "#f6f6f9", dark: "#0b0c14" };

const media = typeof window !== "undefined" && window.matchMedia
  ? window.matchMedia("(prefers-color-scheme: light)")
  : null;

const readPreference = () => {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return PREFERENCES.includes(stored) ? stored : "system";
  } catch {
    return "system";
  }
};

const resolve = (preference) =>
  preference === "system" ? (media?.matches ? "light" : "dark") : preference;

const apply = (theme) => {
  const root = document.documentElement;
  root.classList.toggle("light", theme === "light");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEME_COLORS[theme]);
};

const initialPreference = readPreference();

export const useThemeStore = create((set, get) => ({
  preference: initialPreference,
  theme: resolve(initialPreference),

  setPreference: (preference) => {
    try {
      localStorage.setItem(THEME_KEY, preference);
    } catch {
      // Private mode or storage full: the choice just won't be remembered.
    }
    const theme = resolve(preference);
    apply(theme);
    set({ preference, theme });
  },

  // Called when the device switches between light and dark.
  syncWithSystem: () => {
    if (get().preference !== "system") return;
    const theme = resolve("system");
    apply(theme);
    set({ theme });
  },
}));

apply(resolve(initialPreference));
media?.addEventListener?.("change", () => useThemeStore.getState().syncWithSystem());

// "light" or "dark", already resolved from "system".
export const useTheme = () => useThemeStore((s) => s.theme);
