// Small building blocks shared by the restyled pages (Transacciones,
// Reportes, Evolución, Compras), so they keep the dashboard's look.

export function PageTitle({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400 md:text-[15px]">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, action, className = "", padding = "p-5 md:p-6", children }) {
  return (
    <section className={`rounded-2xl border border-slate-800 bg-slate-900 light:shadow-xs ${padding} ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-base font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

// options: [[value, label], ...]
export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-0.5 self-start rounded-full border border-slate-800 bg-slate-900 p-0.5 text-xs font-medium sm:self-auto">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={`rounded-full px-3 py-1 ${
            value === key ? "bg-slate-800 text-slate-50 light:bg-indigo-500/15 light:text-indigo-300" : "text-slate-400 hover:text-slate-50"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Initial({ text, className = "h-10 w-10" }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-800 text-sm font-bold text-slate-400 ${className}`} aria-hidden="true">
      {(text || "?").trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function Icon({ d, size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export const ICONS = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  download: "M12 4v12M6 10l6 6 6-6M4 20h16",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  chevron: "m6 9 6 6 6-6",
  file: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5ZM14 3v5h5",
  cart: "M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.4a1 1 0 0 0 1-.8L21 8H6.2M9 20.5h.01M18 20.5h.01",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  box: "M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8",
  store: "M3 9 4.5 4h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  x: "M6 6l12 12M18 6 6 18",
};

// Pill-shaped native <select> (keeps the OS picker on phones).
export function PillSelect({ value, onChange, label, children, active, className = "" }) {
  return (
    <span className={`relative inline-flex shrink-0 items-center ${className}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={`appearance-none rounded-full border py-1.5 pr-8 pl-3 text-xs font-medium focus:border-indigo-500 focus:outline-hidden ${
          active ? "border-indigo-500/50 bg-indigo-500/10 text-indigo-300" : "border-slate-800 bg-slate-900 text-slate-300"
        }`}
      >
        {children}
      </select>
      <Icon d={ICONS.chevron} size={12} className="pointer-events-none absolute right-3 opacity-60" />
    </span>
  );
}
