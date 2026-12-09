import { useTheme } from "../store/themeStore";

// Colors for Recharts, which takes them as props instead of Tailwind classes.
// Dark keeps the original look; light uses lighter grid lines, darker axis
// text, a white tooltip, and each series color one shade darker so it keeps
// at least 3:1 contrast on white (WCAG AA for graphics).
const BASE = {
  dark: {
    grid: "#2a2c3d",
    gridSoft: "#1d1e2b",
    axis: "#a4a6b8",
    muted: "#2c2e40",
    tooltip: { backgroundColor: "#1b1c29", border: "1px solid #303245", borderRadius: 12 },
    tooltipItem: "#e2e3ea",
    legendText: "#c9cad6",
    surface: "#13141f",
    separator: "#0b0c14",
    cursor: "#30324555",
    reference: "#4a4c62",
  },
  light: {
    grid: "#e8e8ef",
    gridSoft: "#efeff4",
    axis: "#555769",
    muted: "#dcdde6",
    tooltip: { backgroundColor: "#ffffff", border: "1px solid #e8e8ef", borderRadius: 12 },
    tooltipItem: "#23242f",
    legendText: "#555769",
    surface: "#ffffff",
    separator: "#ffffff",
    cursor: "#9a9cb033",
    reference: "#9a9cb0",
  },
};

// Dark shade -> light shade. Covers the category palette users pick from
// (Tailwind 500s) and the fixed series colors; anything else is shown as is.
const LIGHT_SHADES = {
  "#6366f1": "#4f46e5",
  "#8b5cf6": "#7c3aed",
  "#a855f7": "#9333ea",
  "#ec4899": "#db2777",
  "#f43f5e": "#e11d48",
  "#ef4444": "#dc2626",
  "#f97316": "#ea580c",
  "#eab308": "#d97706",
  "#22c55e": "#16a34a",
  "#14b8a6": "#0d9488",
  "#0ea5e9": "#0284c7",
  "#3b82f6": "#2563eb",
  "#3987e5": "#2b74d0",
  "#c98500": "#a16207",
  "#9085e9": "#7468d8",
  "#e66767": "#d64545",
  "#475569": "#94a3b8",
};

export function useChartTheme() {
  const theme = useTheme();
  const color = (hex) => (theme === "light" && hex ? LIGHT_SHADES[hex.toLowerCase()] || hex : hex);
  return { theme, ...BASE[theme], color };
}
