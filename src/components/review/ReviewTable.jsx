import { useMemo, useState } from "react";
import { Icon, ICONS } from "../common/PageParts";
import { useChartTheme } from "../../theme/chartTheme";

// The parsed transactions, read as text: tapping the pencil (or the row on
// phones) opens its fields to edit. The category is a pill that is also a
// <select>; rows without one show buttons with likely categories.

const PENCIL = "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4";
const SPARKLE = "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6";

const formatAmount = (value, currency) => {
  try {
    return new Intl.NumberFormat("es-UY", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
  } catch {
    // not an ISO code (the currency is free text while reviewing)
    return `${currency} ${new Intl.NumberFormat("es-UY", { maximumFractionDigits: 2 }).format(value)}`;
  }
};

const formatDate = (iso) => {
  const [, m, d] = (iso || "").split("-");
  return d ? `${d}/${m}` : iso || "—";
};

const normalize = (text) => (text || "").trim().toLowerCase();

// Up to 3 categories for a row without one: the parser's suggestion when it
// matches one of the user's categories, the category of other rows from the
// same merchant, then the ones used most in this statement.
export function suggestionsFor(row, rows, categories) {
  const byName = new Map(categories.map((c) => [normalize(c.name), c]));
  const picks = [];
  const add = (category) => {
    if (category && !picks.some((c) => c.id === category.id)) picks.push(category);
  };
  add(byName.get(normalize(row.suggested_category)));
  const merchant = normalize(row.merchant);
  if (merchant) {
    rows
      .filter((r) => r.id !== row.id && r.category_id && normalize(r.merchant) === merchant)
      .forEach((r) => add(categories.find((c) => c.id === r.category_id)));
  }
  const counts = {};
  rows.forEach((r) => {
    if (r.category_id) counts[r.category_id] = (counts[r.category_id] || 0) + 1;
  });
  Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([id]) => add(categories.find((c) => c.id === id)));
  return picks.slice(0, 3);
}

function CategoryPill({ row, categories, onPick }) {
  const ct = useChartTheme();
  const category = categories.find((c) => c.id === row.category_id);
  return (
    <span className="relative inline-flex max-w-full">
      <span
        className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
          category ? "bg-slate-800 text-slate-200" : "border border-dashed border-amber-400/60 text-amber-300"
        }`}
      >
        {category && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ct.color(category.color || "#6366f1") }} />}
        <span className="truncate">{category ? category.name : "Sin categoría"}</span>
        <Icon d={ICONS.chevron} size={12} className="shrink-0 opacity-60" />
      </span>
      <select
        value={row.category_id ?? ""}
        onChange={(e) => onPick(e.target.value || null)}
        aria-label={`Categoría de ${row.merchant || row.description || "el movimiento"}`}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">Sin categoría</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </span>
  );
}

function Suggestions({ row, rows, categories, onPick }) {
  const ct = useChartTheme();
  const picks = useMemo(() => suggestionsFor(row, rows, categories), [row, rows, categories]);
  if (row.category_id || picks.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] text-slate-500">¿Es…?</span>
      {picks.map((c, index) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onPick(c.id)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            index === 0 ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-300" : "border-slate-700 text-slate-300 hover:border-slate-500"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: ct.color(c.color || "#6366f1") }} />
          {c.name}
        </button>
      ))}
    </div>
  );
}

function SourceIcon({ row }) {
  return row.category_source === "user" ? (
    <span className="text-sky-300" title="Editado por vos">
      <Icon d={PENCIL} size={15} />
    </span>
  ) : (
    <span className="text-slate-600" title="Categoría sugerida automáticamente">
      <Icon d={SPARKLE} size={15} />
    </span>
  );
}

const input =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-50 focus:border-indigo-500 focus:outline-hidden";

function EditFields({ row, onField, onDone }) {
  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 md:grid-cols-[8.5rem_1fr_1fr_7rem_5rem_auto] md:items-end">
      <label className="text-xs text-slate-400">
        Fecha
        <input type="date" value={row.date ?? ""} onChange={(e) => onField("date", e.target.value)} className={`${input} mt-1`} />
      </label>
      <label className="col-span-2 text-xs text-slate-400 md:col-span-1">
        Descripción
        <input type="text" value={row.description ?? ""} onChange={(e) => onField("description", e.target.value)} className={`${input} mt-1`} />
      </label>
      <label className="col-span-2 text-xs text-slate-400 md:col-span-1">
        Comercio
        <input type="text" value={row.merchant ?? ""} onChange={(e) => onField("merchant", e.target.value)} className={`${input} mt-1`} />
      </label>
      <label className="text-xs text-slate-400">
        Monto
        <input
          type="number"
          step="0.01"
          value={row.amount ?? ""}
          onChange={(e) => onField("amount", Number(e.target.value))}
          className={`${input} mt-1 text-right`}
        />
      </label>
      <label className="text-xs text-slate-400">
        Moneda
        <input type="text" value={row.currency ?? ""} onChange={(e) => onField("currency", e.target.value.toUpperCase())} className={`${input} mt-1`} />
      </label>
      <button type="button" onClick={onDone} className="col-span-2 rounded-full bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 md:col-span-1">
        Listo
      </button>
    </div>
  );
}

function ReviewTable({ rows, allRows, categories, onChangeRow, onDeleteRow }) {
  const [editingId, setEditingId] = useState(null);

  const update = (row, field, value) =>
    onChangeRow({
      ...row,
      [field]: value,
      // a category the user picks counts as theirs; editing other fields keeps its origin
      category_source: field === "category_id" ? "user" : row.category_source || "user",
    });

  const toggleEdit = (row) => setEditingId((id) => (id === row.id ? null : row.id));

  if (rows.length === 0) {
    return <p className="px-5 py-10 text-center text-sm text-slate-400">No hay movimientos acá.</p>;
  }

  return (
    <>
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="text-xs text-slate-400">
          <tr className="border-b border-slate-800">
            <th className="px-4 py-2.5 font-medium">Fecha</th>
            <th className="px-2 py-2.5 font-medium">Movimiento</th>
            <th className="px-2 py-2.5 font-medium">Categoría</th>
            <th className="px-4 py-2.5 text-right font-medium">Monto</th>
            <th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <FragmentRow
              key={row.id}
              row={row}
              editing={editingId === row.id}
              allRows={allRows}
              categories={categories}
              onField={(field, value) => update(row, field, value)}
              onEdit={() => toggleEdit(row)}
              onDelete={() => onDeleteRow(row.id)}
            />
          ))}
        </tbody>
      </table>

      <ul className="md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="border-b border-slate-800 px-4 py-3 last:border-0">
            <button type="button" onClick={() => toggleEdit(row)} className="flex w-full justify-between gap-3 text-left">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{row.merchant || row.description || "—"}</span>
                <span className="block truncate text-xs text-slate-500">
                  {formatDate(row.date)} · {row.description}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{formatAmount(row.amount, row.currency || "UYU")}</span>
            </button>
            <div className="mt-2 flex items-center justify-between gap-2">
              <CategoryPill row={row} categories={categories} onPick={(id) => update(row, "category_id", id)} />
              <span className="flex items-center gap-2">
                <SourceIcon row={row} />
                <button type="button" onClick={() => onDeleteRow(row.id)} aria-label="Quitar movimiento" className="p-1 text-slate-600 hover:text-red-400">
                  <Icon d={ICONS.trash} size={15} />
                </button>
              </span>
            </div>
            <Suggestions row={row} rows={allRows} categories={categories} onPick={(id) => update(row, "category_id", id)} />
            {editingId === row.id && (
              <div className="mt-3">
                <EditFields row={row} onField={(field, value) => update(row, field, value)} onDone={() => setEditingId(null)} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function FragmentRow({ row, editing, allRows, categories, onField, onEdit, onDelete }) {
  return (
    <>
      <tr className={`border-slate-800 align-top ${editing ? "bg-indigo-500/[.06]" : "border-b hover:bg-slate-800/30"}`}>
        <td className="px-4 py-3 tabular-nums text-slate-400">{formatDate(row.date)}</td>
        <td className="max-w-72 px-2 py-3">
          <p className="truncate font-semibold">{row.merchant || row.description || "—"}</p>
          {row.merchant && <p className="truncate text-xs text-slate-500">{row.description}</p>}
          {row.installment_tot ? (
            <p className="text-xs text-slate-500">
              Cuota {row.installment_num}/{row.installment_tot}
            </p>
          ) : null}
        </td>
        <td className="px-2 py-3">
          <CategoryPill row={row} categories={categories} onPick={(id) => onField("category_id", id)} />
          <Suggestions row={row} rows={allRows} categories={categories} onPick={(id) => onField("category_id", id)} />
        </td>
        <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums">{formatAmount(row.amount, row.currency || "UYU")}</td>
        <td className="pr-3 py-3">
          <span className="flex items-center justify-end gap-1.5">
            <SourceIcon row={row} />
            <button type="button" onClick={onEdit} aria-label="Editar movimiento" aria-expanded={editing} className={`rounded-full p-1 ${editing ? "text-indigo-300" : "text-slate-500 hover:text-slate-50"}`}>
              <Icon d={PENCIL} size={15} />
            </button>
            <button type="button" onClick={onDelete} aria-label="Quitar movimiento" className="rounded-full p-1 text-slate-600 hover:text-red-400">
              <Icon d={ICONS.trash} size={15} />
            </button>
          </span>
        </td>
      </tr>
      {editing && (
        <tr className="border-b border-slate-800 bg-indigo-500/[.06]">
          <td colSpan={5} className="px-4 pb-3">
            <EditFields row={row} onField={onField} onDone={onEdit} />
          </td>
        </tr>
      )}
    </>
  );
}

export default ReviewTable;
