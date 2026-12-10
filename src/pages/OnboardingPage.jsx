import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { seedCategories } from "../api/categories";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import { Icon, ICONS } from "../components/common/PageParts";
import { useAuthStore } from "../store/authStore";
import { displayFirstName } from "../store/userName";
import { useChartTheme } from "../theme/chartTheme";

// Welcome after signing up (email or Google): the gradient panel of the login
// with a greeting and the 3 steps, and next to it the categories to start with
// and "¿Por dónde arrancás?", which saves them and opens that screen.
const SUGGESTED = [
  { name: "Supermercado", color: "#6366f1", selected: true },
  { name: "Restaurantes", color: "#8b5cf6", selected: true },
  { name: "Servicios", color: "#ec4899", selected: true },
  { name: "Transporte", color: "#f43f5e", selected: true },
  { name: "Combustible", color: "#f97316", selected: true },
  { name: "Salud", color: "#eab308", selected: true },
  { name: "Entretenimiento", color: "#a855f7", selected: true },
  { name: "Ropa", color: "#22c55e", selected: false },
  { name: "Hogar", color: "#14b8a6", selected: false },
  { name: "Educación", color: "#0ea5e9", selected: false },
];
// Colors for the categories the user adds here, in turn.
const EXTRA_COLORS = ["#06b6d4", "#84cc16", "#d946ef", "#64748b", "#f59e0b"];

const STEPS = ["Elegí tus categorías", "Subí tu primer estado de cuenta", "Mirá a dónde va la plata"];

const CHECK = "M5 12.5 10 17 19 7";
const PLUS = "M12 5v14M5 12h14";
const ARROW = "M5 12h14M13 6l6 6-6 6";
const UPLOAD = "M12 16V4M6 10l6-6 6 6M4 20h16";
const MAIL = "M4 6h16v12H4zM4 7l8 6 8-6";

const START_OPTIONS = [
  { to: "/upload", icon: UPLOAD, title: "Subir el PDF", text: "El estado de cuenta tal cual te lo manda el banco." },
  { to: "/email-import", icon: MAIL, title: "Reenviarlo por mail", text: "Te damos una dirección; reenviás el mail del banco y se carga solo." },
  { to: "/purchase", icon: ICONS.cart, title: "Empezar por el súper", text: "Anotá tu próxima compra y mirá en qué se va." },
];

function CategoryToggle({ category, onToggle }) {
  const ct = useChartTheme();
  const on = category.selected;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
        on
          ? "border-indigo-500/60 bg-indigo-500/10 text-slate-50"
          : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700"
      }`}
    >
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ct.color(category.color) }} />
      <span className="min-w-0 flex-1 truncate">{category.name}</span>
      <span
        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
          on ? "bg-indigo-500 text-white" : "border border-slate-700"
        }`}
      >
        {on && <Icon d={CHECK} size={12} />}
      </span>
    </button>
  );
}

function OnboardingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const firstName = displayFirstName(user);
  const [categories, setCategories] = useState(SUGGESTED);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState("");

  const selectedCount = categories.filter((c) => c.selected).length;

  const toggle = (name) =>
    setCategories((prev) => prev.map((c) => (c.name === name ? { ...c, selected: !c.selected } : c)));

  const addCategory = (event) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      setCategories((prev) => prev.map((c) => (c === existing ? { ...c, selected: true } : c)));
    } else {
      const added = categories.length - SUGGESTED.length;
      const color = EXTRA_COLORS[added % EXTRA_COLORS.length];
      setCategories((prev) => [...prev, { name, color, selected: true }]);
    }
    setNewName("");
  };

  const saveAndGo = async (to) => {
    const selected = categories.filter((c) => c.selected);
    if (selected.length === 0) {
      setError("Elegí al menos una categoría para empezar.");
      return;
    }
    setError("");
    setSaving(to);
    try {
      await seedCategories(selected.map(({ name, color }) => ({ name, color })));
      navigate(to, { replace: true });
    } catch (err) {
      console.error(err);
      setError("No pudimos guardar tus categorías. Probá de nuevo.");
      setSaving(null);
    }
  };

  return (
    <div className="relative grid min-h-screen bg-slate-950 lg:grid-cols-[1fr_1.1fr]">
      <div className="absolute right-4 top-4 z-10 lg:right-6 lg:top-6">
        <ThemeToggle variant="icon" />
      </div>

      <div className="relative overflow-hidden bg-hero px-6 pt-8 pb-24 text-white lg:m-4 lg:rounded-3xl lg:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-10 h-80 w-80 rounded-full bg-white/5" aria-hidden="true" />
        <div className="relative flex items-center gap-2">
          <Logo showName={false} />
          <span className="text-lg font-bold">Finview</span>
        </div>
        <p className="relative mt-8 text-[30px] font-bold leading-tight tracking-tight lg:mt-24 lg:text-[44px]">
          {firstName ? `¡Hola, ${firstName}!` : "¡Hola!"}
          <br />
          Ya casi estamos.
        </p>
        <p className="relative mt-3 max-w-md text-white/80 lg:text-lg">
          Elegí cómo querés agrupar tus gastos y empezá a subir tus estados de cuenta.
        </p>
        <ol className="relative mt-8 hidden space-y-3 text-[15px] lg:block">
          {STEPS.map((text, i) => (
            <li key={text} className="flex items-center gap-3">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                  i === 0 ? "bg-white text-[#4338ca]" : "bg-white/20"
                }`}
              >
                {i + 1}
              </span>
              {text}
            </li>
          ))}
        </ol>
      </div>

      <div className="relative -mt-16 flex items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center lg:py-10">
        <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl shadow-black/20 light:shadow-black/5 md:p-8">
          <h1 className="text-2xl font-bold tracking-tight">Tus categorías</h1>
          <p className="mt-1 mb-5 text-sm text-slate-400">
            Así se van a agrupar tus gastos. Marcamos las más comunes; sacá o sumá las que quieras.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {categories.map((category) => (
              <CategoryToggle key={category.name} category={category} onToggle={() => toggle(category.name)} />
            ))}
          </div>

          <form onSubmit={addCategory} className="mt-3 flex gap-2">
            <label className="flex flex-1 items-center gap-2 rounded-xl border border-dashed border-slate-700 px-3 text-sm text-slate-500 focus-within:border-indigo-500">
              <Icon d={PLUS} size={16} />
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={60}
                placeholder="Agregar otra, ej.: Mascotas"
                aria-label="Agregar otra categoría"
                className="w-full bg-transparent py-2.5 text-slate-50 placeholder:text-slate-500 focus:outline-hidden"
              />
            </label>
            {newName.trim() && (
              <button type="submit" className="rounded-full border border-slate-700 px-4 text-sm font-medium text-slate-200 hover:border-slate-600">
                Agregar
              </button>
            )}
          </form>
          <p className="mt-2 text-xs text-slate-500">
            {selectedCount === 1 ? "1 elegida" : `${selectedCount} elegidas`} · Podés cambiarlas cuando quieras en Categorías.
          </p>

          <h2 className="mt-7 text-base font-bold">¿Por dónde arrancás?</h2>
          <p className="mt-0.5 mb-3 text-sm text-slate-400">Guardamos tus categorías y te llevamos ahí.</p>
          <div className="space-y-2">
            {START_OPTIONS.map((option) => (
              <button
                key={option.to}
                type="button"
                disabled={saving !== null}
                onClick={() => saveAndGo(option.to)}
                className="group flex w-full items-center gap-3 rounded-xl border border-slate-800 p-3 text-left transition-colors hover:border-indigo-500/60 hover:bg-indigo-500/5 disabled:opacity-60"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                  <Icon d={option.icon} size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-50">{option.title}</span>
                  <span className="block text-xs text-slate-400">{option.text}</span>
                </span>
                <span className="text-slate-500 group-hover:text-indigo-400">
                  {saving === option.to ? <span className="text-xs">Guardando…</span> : <Icon d={ARROW} size={16} />}
                </span>
              </button>
            ))}
          </div>

          {error && <p className="mt-3 text-sm text-rose-400" role="alert">{error}</p>}

          <button
            type="button"
            disabled={saving !== null}
            onClick={() => saveAndGo("/")}
            className="mt-5 w-full text-center text-sm font-medium text-slate-400 hover:text-slate-200 disabled:opacity-60"
          >
            {saving === "/" ? "Guardando…" : "Lo hago después, ir al inicio →"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default OnboardingPage;
