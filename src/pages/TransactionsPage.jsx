import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getByBank, getTransactions, deleteTransaction, updateTransactionCategory } from "../api/stats";
import { listCategories } from "../api/categories";
import AppHeader from "../components/common/AppHeader";
import { Card, Icon, ICONS, Initial, PageTitle, PillSelect, Segmented } from "../components/common/PageParts";
import { useConfirm, useToast } from "../components/common/Dialogs";
import { useChartTheme } from "../theme/chartTheme";

const PAGE_SIZE = 20;
const UNCATEGORIZED = "__none__";

// Statement amounts: spend is positive, refunds and credits are negative.
const formatMoney = (value, currency) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);

const formatDate = (iso) => {
  const [, m, d] = (iso || "").split("-");
  return d ? `${d}/${m}` : iso;
};

// 1 2 3 … 13, always with the first, the last and the neighbors of the current page
const pageNumbers = (page, totalPages) => {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, index) => {
    if (index && p - sorted[index - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
};

function Amount({ value, currency, className = "" }) {
  return (
    <span className={`font-semibold tabular-nums ${value < 0 ? "text-emerald-400" : ""} ${className}`}>
      {value < 0 ? "+ " : ""}
      {formatMoney(Math.abs(value), currency)}
    </span>
  );
}

// The category as a pill that is also a <select>, to change it right there
function CategoryPicker({ transaction, categories, onChange, busy }) {
  const ct = useChartTheme();
  const category = categories.find((c) => c.id === transaction.category_id);
  const none = !transaction.category_id;
  return (
    <span className="relative inline-flex max-w-full">
      <span
        className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
          none ? "border border-dashed border-amber-400/60 text-amber-300" : "bg-slate-800 text-slate-200"
        } ${busy ? "opacity-50" : ""}`}
      >
        {!none && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ct.color(category?.color || "#6366f1") }} />}
        <span className="truncate">{transaction.category_name || "Sin categoría"}</span>
        <Icon d={ICONS.chevron} size={12} className="shrink-0 opacity-60" />
      </span>
      <select
        value={transaction.category_id || ""}
        disabled={busy}
        onChange={(e) => onChange(transaction, e.target.value || null)}
        aria-label={`Categoría de ${transaction.merchant || transaction.description || "la transacción"}`}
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

function TransactionsPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const [currency, setCurrency] = useState("UYU");
  const [searchInput, setSearchInput] = useState("");
  // ?categoria=<id> or ?categoria=sin opens the page filtered (links from Categorías).
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => {
    const category = searchParams.get("categoria");
    return { search: "", startDate: "", endDate: "", category: category === "sin" ? UNCATEGORIZED : category || "", bank: "" };
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [banks, setBanks] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    listCategories().then(setCategories).catch((err) => console.error(err));
    getByBank("all")
      .then((list) => setBanks(list.map((b) => b.bank)))
      .catch((err) => console.error(err));
  }, []);

  // Search as you type, without one request per key
  useEffect(() => {
    const timer = setTimeout(() => setFilters((prev) => (prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim() })), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Any filter change goes back to the first page
  useEffect(() => setPage(1), [filters, currency]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getTransactions({
      page,
      page_size: PAGE_SIZE,
      currency,
      ...(filters.search && { search: filters.search }),
      ...(filters.startDate && { start_date: filters.startDate }),
      ...(filters.endDate && { end_date: filters.endDate }),
      ...(filters.bank && { bank: filters.bank }),
      ...(filters.category === UNCATEGORIZED ? { uncategorized: true } : filters.category ? { category_id: filters.category } : {}),
    })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters, currency, page, reload]);

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const handleDelete = async (transaction) => {
    const ok = await confirm({
      title: "¿Borrar esta transacción?",
      message: "No se puede deshacer.",
      confirmLabel: "Borrar",
      danger: true,
    });
    if (!ok) return;
    setBusyId(transaction.id);
    try {
      await deleteTransaction(transaction.id);
      setReload((n) => n + 1);
    } catch (err) {
      console.error(err);
      toast.error("No se pudo borrar la transacción.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCategory = async (transaction, categoryId) => {
    setBusyId(transaction.id);
    try {
      const updated = await updateTransactionCategory(transaction.id, categoryId);
      setData((prev) => ({ ...prev, items: prev.items.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)) }));
      // the totals (uncategorized) change too
      setReload((n) => n + 1);
    } catch (err) {
      console.error(err);
      toast.error("No se pudo cambiar la categoría.");
    } finally {
      setBusyId(null);
    }
  };

  const items = data?.items ?? [];
  const summary = data?.summary;
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;

  const periodLabel = useMemo(() => {
    const { startDate, endDate } = filters;
    if (startDate && endDate) return `${formatDate(startDate)} al ${formatDate(endDate)}`;
    if (startDate) return `Desde el ${formatDate(startDate)}`;
    if (endDate) return `Hasta el ${formatDate(endDate)}`;
    return "Todo el historial";
  }, [filters]);

  const exportCSV = () => {
    const headers = ["Fecha", "Descripción", "Comercio", "Banco", "Monto", "Moneda", "Categoría"];
    const rows = items.map((t) => [t.date, t.description || "", t.merchant || "", t.bank_name || "", t.amount, t.currency, t.category_name || "Sin categoría"]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.map((c) => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transacciones_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasFilters = filters.search || filters.startDate || filters.endDate || filters.category || filters.bank;
  const dateInput =
    "rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 focus:border-indigo-500 focus:outline-hidden";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader showUpload />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <PageTitle title="Transacciones" subtitle="Todo lo que gastaste, con filtros y exportación.">
          <Segmented label="Moneda" options={[["UYU", "UYU"], ["USD", "USD"]]} value={currency} onChange={setCurrency} />
          <button
            type="button"
            onClick={exportCSV}
            disabled={items.length === 0}
            className="inline-flex items-center gap-2 rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            <Icon d={ICONS.download} size={16} />
            Exportar CSV
          </button>
        </PageTitle>

        {summary && (
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <section className="relative col-span-2 overflow-hidden rounded-2xl bg-hero p-5 text-white sm:col-span-1">
              <div className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-white/[.07]" aria-hidden="true" />
              <p className="relative text-sm text-white/80">Gastado</p>
              <p className="relative mt-1 text-3xl font-bold tabular-nums">{formatMoney(summary.spent, currency)}</p>
              <p className="relative mt-1 text-xs text-white/75">
                {periodLabel} · {total} {total === 1 ? "movimiento" : "movimientos"}
              </p>
            </section>
            <Card padding="p-5">
              <p className="text-sm text-slate-400">Devoluciones y créditos</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-emerald-400 md:text-2xl">+ {formatMoney(summary.credits, currency)}</p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.credits_count} {summary.credits_count === 1 ? "movimiento" : "movimientos"}
              </p>
            </Card>
            <Card padding="p-5">
              <p className="text-sm text-slate-400">Sin categoría</p>
              <p className="mt-1 text-xl font-bold tabular-nums md:text-2xl">
                {summary.uncategorized_count}
                <span className="text-base font-medium text-slate-400"> · {formatMoney(summary.uncategorized, currency)}</span>
              </p>
              {summary.uncategorized_count > 0 && filters.category !== UNCATEGORIZED ? (
                <button type="button" onClick={() => setFilter("category", UNCATEGORIZED)} className="mt-1 text-xs font-medium text-indigo-300 hover:text-indigo-200">
                  Ver y categorizar →
                </button>
              ) : (
                <p className="mt-1 text-xs text-slate-500">{summary.uncategorized_count ? "Mostrando solo estas" : "Todo categorizado"}</p>
              )}
            </Card>
          </div>
        )}

        <Card padding="p-0" className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-800 p-4 lg:flex-row lg:items-center">
            <label className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-950 px-4 py-2 text-sm focus-within:border-indigo-500 lg:w-72">
              <Icon d={ICONS.search} size={16} className="shrink-0 text-slate-500" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar comercio o descripción"
                className="w-full bg-transparent text-slate-50 placeholder-slate-500 focus:outline-hidden"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" aria-label="Desde" value={filters.startDate} onChange={(e) => setFilter("startDate", e.target.value)} className={dateInput} />
              <span className="text-xs text-slate-500">al</span>
              <input type="date" aria-label="Hasta" value={filters.endDate} onChange={(e) => setFilter("endDate", e.target.value)} className={dateInput} />
              <PillSelect label="Categoría" value={filters.category} onChange={(v) => setFilter("category", v)} active={!!filters.category}>
                <option value="">Todas las categorías</option>
                <option value={UNCATEGORIZED}>Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </PillSelect>
              {banks.length > 1 && (
                <PillSelect label="Banco" value={filters.bank} onChange={(v) => setFilter("bank", v)} active={!!filters.bank}>
                  <option value="">Todos los bancos</option>
                  {banks.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </PillSelect>
              )}
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({ search: "", startDate: "", endDate: "", category: "", bank: "" });
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-50"
                >
                  <Icon d={ICONS.x} size={14} />
                  Limpiar
                </button>
              )}
            </div>
          </div>

          {loading && !data ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">Cargando…</p>
          ) : items.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">No hay transacciones{hasFilters ? " con estos filtros" : ""}.</p>
          ) : (
            <div className={loading ? "opacity-60" : ""}>
              <table className="hidden w-full text-left text-sm md:table">
                <thead className="text-xs text-slate-400">
                  <tr className="border-b border-slate-800">
                    <th className="px-5 py-3 font-medium">Fecha</th>
                    <th className="px-3 py-3 font-medium">Comercio</th>
                    <th className="px-3 py-3 font-medium">Categoría</th>
                    <th className="px-3 py-3 font-medium">Banco</th>
                    <th className="px-3 py-3 text-right font-medium">Monto</th>
                    <th className="w-12 px-3" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((t) => (
                    <tr key={t.id} className="border-b border-slate-800 last:border-0 hover:bg-slate-800/40">
                      <td className="px-5 py-3 tabular-nums text-slate-400">{formatDate(t.date)}</td>
                      <td className="max-w-80 px-3 py-3">
                        <div className="flex items-center gap-3">
                          <Initial text={t.merchant || t.description} className="h-8 w-8" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{t.merchant || t.description || "—"}</p>
                            {t.merchant && t.description && <p className="truncate text-xs text-slate-500">{t.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <CategoryPicker transaction={t} categories={categories} onChange={handleCategory} busy={busyId === t.id} />
                      </td>
                      <td className="px-3 py-3 text-slate-400">{t.bank_name || "—"}</td>
                      <td className="px-3 py-3 text-right">
                        <Amount value={t.amount} currency={t.currency} />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(t)}
                          disabled={busyId === t.id}
                          aria-label="Borrar transacción"
                          className="rounded-full p-1 text-slate-600 hover:text-red-400 disabled:opacity-50"
                        >
                          <Icon d={ICONS.trash} size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <ul className="md:hidden">
                {items.map((t) => (
                  <li key={t.id} className="flex items-start gap-3 border-b border-slate-800 px-4 py-3 last:border-0">
                    <Initial text={t.merchant || t.description} className="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2">
                        <p className="truncate text-sm font-semibold">{t.merchant || t.description || "—"}</p>
                        <Amount value={t.amount} currency={t.currency} className="shrink-0 text-sm" />
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="shrink-0 text-xs text-slate-500">
                          {formatDate(t.date)}
                          {t.bank_name ? ` · ${t.bank_name}` : ""}
                        </span>
                        <span className="flex min-w-0 items-center gap-1">
                          <CategoryPicker transaction={t} categories={categories} onChange={handleCategory} busy={busyId === t.id} />
                          <button
                            type="button"
                            onClick={() => handleDelete(t)}
                            disabled={busyId === t.id}
                            aria-label="Borrar transacción"
                            className="shrink-0 rounded-full p-1 text-slate-600 hover:text-red-400"
                          >
                            <Icon d={ICONS.trash} size={15} />
                          </button>
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-3 text-sm">
              <span className="text-slate-400">
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} de {total}
              </span>
              {totalPages > 1 && (
                <nav aria-label="Páginas" className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage(page - 1)}
                    disabled={page <= 1}
                    aria-label="Página anterior"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 disabled:opacity-40"
                  >
                    ‹
                  </button>
                  {pageNumbers(page, totalPages).map((p, index) =>
                    p === "…" ? (
                      <span key={`gap-${index}`} className="px-1 text-slate-500">
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        aria-current={p === page ? "page" : undefined}
                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 ${
                          p === page ? "bg-indigo-500 text-white" : "text-slate-400 hover:bg-slate-800"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages}
                    aria-label="Página siguiente"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 disabled:opacity-40"
                  >
                    ›
                  </button>
                </nav>
              )}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}

export default TransactionsPage;
