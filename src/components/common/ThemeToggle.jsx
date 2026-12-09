import { useEffect, useRef, useState } from "react";
import { useThemeStore } from "../../store/themeStore";

// Picker for the light / dark theme. Three looks:
// - "menu" (desktop header): an icon button that opens Claro / Oscuro / Sistema
// - "segmented" (phone menu): the three options side by side
// - "icon" (login, register, public pages): the same icon button, opening the list
const OPTIONS = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
  { value: "system", label: "Sistema" },
];

function ThemeIcon({ value, size = 18 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  if (value === "light") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  }
  if (value === "dark") {
    return (
      <svg {...common}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

function ThemeToggle({ variant = "menu" }) {
  const preference = useThemeStore((s) => s.preference);
  const theme = useThemeStore((s) => s.theme);
  const setPreference = useThemeStore((s) => s.setPreference);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (variant === "segmented") {
    return (
      <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-1 rounded-lg border border-slate-700 p-1">
        {OPTIONS.map((option) => {
          const selected = preference === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPreference(option.value)}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-sm ${
                selected ? "bg-indigo-500 text-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <ThemeIcon value={option.value} size={15} />
              {option.label}
            </button>
          );
        })}
      </div>
    );
  }

  const current = OPTIONS.find((o) => o.value === preference);
  const size = variant === "icon" ? "h-9 w-9" : "h-8 w-8";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Tema: ${current.label}`}
        title={`Tema: ${current.label}`}
        className={`inline-flex ${size} items-center justify-center rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800`}
      >
        {/* "Sistema" shows the sun or moon that is in effect right now */}
        <ThemeIcon value={theme} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Tema"
          className="absolute right-0 top-full z-50 mt-2 w-40 rounded-lg border border-slate-700 bg-slate-900 p-1 shadow-lg"
        >
          {OPTIONS.map((option) => {
            const selected = preference === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setPreference(option.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm ${
                  selected ? "bg-indigo-500/15 text-indigo-300" : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <ThemeIcon value={option.value} />
                <span className="flex-1">{option.label}</span>
                {selected && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ThemeToggle;
