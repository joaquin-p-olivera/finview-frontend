import { useThemeStore } from "../../store/themeStore";

// Picker for the light / dark theme. Two looks:
// - "button" (header, login, register, public pages): an icon button; each
//   press moves to the next option, Claro → Oscuro → Sistema → Claro
// - "segmented" (phone menu): the three options side by side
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

function ThemeToggle({ variant = "button" }) {
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);

  if (variant === "segmented") {
    return (
      <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-1 rounded-full border border-slate-800 bg-slate-950 p-1">
        {OPTIONS.map((option) => {
          const selected = preference === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPreference(option.value)}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-sm ${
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

  const index = Math.max(0, OPTIONS.findIndex((o) => o.value === preference));
  const current = OPTIONS[index];
  const next = OPTIONS[(index + 1) % OPTIONS.length];
  const label = `Tema: ${current.label}. Cambiar a ${next.label}`;

  return (
    <button
      type="button"
      onClick={() => setPreference(next.value)}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
    >
      {/* The icon shows the chosen option: sun, moon or monitor for "Sistema" */}
      <ThemeIcon value={current.value} />
    </button>
  );
}

export default ThemeToggle;
