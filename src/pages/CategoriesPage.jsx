import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { listCategories, createCategory, deleteCategory, updateCategory } from "../api/categories";
import { getTransactions } from "../api/stats";
import { getErrorMessage } from "../api/client";
import AppHeader from "../components/common/AppHeader";
import { useConfirm, useToast } from "../components/common/Dialogs";
import {
  BUTTON_CLASS,
  Card,
  Icon,
  ICONS,
  IconButton,
  INPUT_CLASS,
  PageTitle,
  ProgressBar,
} from "../components/common/PageParts";
import { useChartTheme } from "../theme/chartTheme";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#0ea5e9", "#a855f7"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];
const ALERT = "M12 8v5M12 16.5h.01M10.3 3.9 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z";

const formatMoney = (value) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 }).format(value);

const monthName = (ym) => (ym ? MONTHS[Number(ym.split("-")[1]) - 1] : "");

// The next color not used yet, so new categories don't all start indigo.
const nextColor = (categories) => COLORS.find((c) => !categories.some((cat) => cat.color === c)) || COLORS[0];

function ColorPicker({ value, onChange }) {
  const ct = useChartTheme();
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color">
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={`Color ${color}`}
          onClick={() => onChange(color)}
          className={`h-7 w-7 rounded-full ${value === color ? "ring-2 ring-slate-50 ring-offset-2 ring-offset-slate-900" : ""}`}
          style={{ background: ct.color(color) }}
        />
      ))}
    </div>
  );
}

function ColorTile({ color }) {
  const ct = useChartTheme();
  const c = ct.color(color || COLORS[0]);
  return (
    <span
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
      style={{ background: `color-mix(in srgb, ${c} 16%, transparent)` }}
    >
      <span className="h-3.5 w-3.5 rounded-full" style={{ background: c }} />
    </span>
  );
}

function CategoriesPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [uncategorized, setUncategorized] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newCategory, setNewCategory] = useState({ name: "", color: COLORS[0] });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);

  const fetchCategories = async () => {
    try {
      const data = await listCategories();
      setCategories(data);
      setNewCategory((prev) => (prev.name ? prev : { ...prev, color: nextColor(data) }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    // Only the totals: how many transactions still have no category.
    getTransactions({ page: 1, page_size: 1, currency: "UYU", uncategorized: true })
      .then((result) => setUncategorized(result.summary || null))
      .catch((err) => console.error(err));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) {
      setError("Escribí un nombre.");
      return;
    }
    setCreating(true);
    setError("");
    try {
      await createCategory({ name: newCategory.name.trim(), color: newCategory.color });
      setNewCategory({ name: "", color: newCategory.color });
      fetchCategories();
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo crear la categoría."));
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing.name.trim()) return;
    try {
      await updateCategory(editing.id, { name: editing.name.trim(), color: editing.color });
      setEditing(null);
      fetchCategories();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo cambiar la categoría."));
    }
  };

  const handleDelete = async (category) => {
    const count = category.transactions_count || 0;
    const ok = await confirm({
      title: `¿Eliminar "${category.name}"?`,
      message: count
        ? `Sus ${count} ${count === 1 ? "movimiento queda" : "movimientos quedan"} sin categoría.`
        : undefined,
      confirmLabel: "Eliminar",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteCategory(category.id);
      fetchCategories();
    } catch (err) {
      console.error(err);
      toast.error("No se pudo eliminar la categoría.");
    }
  };

  const usageMonth = categories.find((c) => c.usage_month)?.usage_month;
  const maxSpent = Math.max(0, ...categories.map((c) => c.month_spent || 0));
  // Biggest spend first; the ones without spend keep their order at the end.
  const sorted = [...categories].sort((a, b) => (b.month_spent || 0) - (a.month_spent || 0));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader />

      <main className="mx-auto max-w-4xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <PageTitle title="Categorías" subtitle="Cómo se agrupan tus gastos de la tarjeta. Cambiá nombre o color cuando quieras." />

        {uncategorized?.uncategorized_count > 0 && (
          <Card padding="p-4" className="mb-4 border-amber-500/40">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
                <Icon d={ALERT} />
              </span>
              <p className="flex-1 text-sm">
                <b>
                  {uncategorized.uncategorized_count}{" "}
                  {uncategorized.uncategorized_count === 1 ? "movimiento sin categoría" : "movimientos sin categoría"}
                </b>{" "}
                <span className="text-slate-400">
                  por {formatMoney(uncategorized.uncategorized)}. Asignales una para que cuenten en tus reportes.
                </span>
              </p>
              <Link to="/transactions?categoria=sin" className="shrink-0 text-sm font-medium text-indigo-300 hover:text-indigo-200">
                Categorizarlos →
              </Link>
            </div>
          </Card>
        )}

        <Card className="mb-4">
          <form onSubmit={handleCreate}>
            <p className="mb-3 text-sm font-bold">Nueva categoría</p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Nombre, ej.: Mascotas"
                aria-label="Nombre de la categoría"
                value={newCategory.name}
                onChange={(e) => setNewCategory((prev) => ({ ...prev, name: e.target.value }))}
                className={`${INPUT_CLASS} flex-1`}
              />
              <button type="submit" disabled={creating} className={BUTTON_CLASS} aria-label="Agregar">
                <Icon d={ICONS.plus} size={16} />
                <span className="hidden sm:inline">{creating ? "Agregando…" : "Agregar"}</span>
              </button>
            </div>
            <div className="mt-3">
              <ColorPicker value={newCategory.color} onChange={(color) => setNewCategory((prev) => ({ ...prev, color }))} />
            </div>
            {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
          </form>
        </Card>

        {loading ? (
          <p className="py-6 text-center text-slate-400">Cargando…</p>
        ) : categories.length === 0 ? (
          <Card className="text-center text-sm text-slate-400">Todavía no tenés categorías. Creá una arriba.</Card>
        ) : (
          <Card padding="p-2">
            <div className="hidden px-3 pt-2 pb-1 text-xs text-slate-500 sm:flex">
              <span className="flex-1">Categoría</span>
              <span className="w-48">{usageMonth ? `En ${monthName(usageMonth)}` : "Este mes"}</span>
              <span className="w-20" />
            </div>
            <ul>
              {sorted.map((category) => (
                <li
                  key={category.id}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 ${editing?.id === category.id ? "bg-slate-800/50" : ""}`}
                >
                  <ColorTile color={editing?.id === category.id ? editing.color : category.color} />
                  {editing?.id === category.id ? (
                    <form onSubmit={handleUpdate} className="min-w-0 flex-1 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editing.name}
                          onChange={(e) => setEditing((prev) => ({ ...prev, name: e.target.value }))}
                          autoFocus
                          aria-label="Nombre"
                          className={`${INPUT_CLASS} min-w-0 flex-1 !py-1.5`}
                        />
                        <button type="submit" className={`${BUTTON_CLASS} !py-1.5`}>Guardar</button>
                      </div>
                      <ColorPicker value={editing.color} onChange={(color) => setEditing((prev) => ({ ...prev, color }))} />
                      <button type="button" onClick={() => setEditing(null)} className="text-sm text-slate-400 hover:text-slate-50">
                        Cancelar
                      </button>
                    </form>
                  ) : (
                    <>
                      <Link to={`/transactions?categoria=${category.id}`} className="min-w-0 flex-1 hover:text-indigo-300">
                        <p className="truncate text-sm font-semibold">{category.name}</p>
                        <p className="text-xs text-slate-500">
                          {category.transactions_count
                            ? `${category.transactions_count} ${category.transactions_count === 1 ? "movimiento" : "movimientos"}`
                            : "Sin movimientos todavía"}
                        </p>
                      </Link>
                      <div className="hidden w-48 sm:block">
                        <span className="text-xs font-semibold tabular-nums">
                          {category.month_spent ? formatMoney(category.month_spent) : "—"}
                        </span>
                        <ProgressBar
                          pct={maxSpent ? ((category.month_spent || 0) / maxSpent) * 100 : 0}
                          color="var(--color-slate-500)"
                          className="mt-1"
                        />
                      </div>
                      {category.month_spent > 0 && (
                        <span className="text-sm font-semibold tabular-nums sm:hidden">{formatMoney(category.month_spent)}</span>
                      )}
                      <div className="flex justify-end sm:w-20">
                        <IconButton
                          d={ICONS.pencil}
                          label={`Editar ${category.name}`}
                          onClick={() => setEditing({ id: category.id, name: category.name, color: category.color || COLORS[0] })}
                        />
                        <IconButton d={ICONS.trash} label={`Eliminar ${category.name}`} danger onClick={() => handleDelete(category)} />
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </main>
    </div>
  );
}

export default CategoriesPage;
