import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  categorizePurchaseProducts,
  countUnlinkedPurchaseItems,
  dismissPurchaseProductSuggestion,
  linkPurchaseItemsToProducts,
  listPurchaseCategories,
  listPurchaseProducts,
  mergePurchaseProduct,
  updatePurchaseProduct,
} from "../../api/purchase";
import { getErrorMessage } from "../../api/client";
import { cacheKeys, writeCache } from "../../offline/purchaseOffline";
import { matchesProduct } from "./productSearch";
import AppHeader from "../../components/common/AppHeader";
import { useAlert, useConfirm, useToast } from "../../components/common/Dialogs";
import LoadingScreen from "../../components/common/LoadingScreen";
import { Card, Icon, ICONS, IconButton, INPUT_CLASS, PageTitle, PURCHASE_LINKS } from "../../components/common/PageParts";
import { useChartTheme } from "../../theme/chartTheme";

const formatCurrency = (value) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 }).format(value);

const ALL = "all";
const NONE = "none";
const REVIEW = "review";

function CategorySelect({ product, categories, onChange }) {
  const ct = useChartTheme();
  const category = categories.find((c) => c.id === product.category_id);
  const none = !product.category_id;
  return (
    <span className="relative inline-flex max-w-full">
      <span
        className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
          none ? "border border-dashed border-amber-400/60 text-amber-300" : "bg-slate-800 text-slate-200"
        }`}
      >
        {!none && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ct.color(category?.color || "#6366f1") }} />}
        <span className="truncate">{product.category_name || "Sin categoría"}</span>
        {product.category_source === "ai" && (
          <span title="Categoría elegida por la IA" className="shrink-0 text-indigo-300">
            <Icon d={ICONS.sparkle} size={12} />
          </span>
        )}
        <Icon d={ICONS.chevron} size={12} className="shrink-0 opacity-60" />
      </span>
      <select
        value={product.category_id || ""}
        onChange={(e) => onChange(product, e.target.value)}
        aria-label={`Categoría de ${product.name}`}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">Sin categoría</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
    </span>
  );
}

// Where the last price sits between the lowest and highest paid.
function PriceRange({ product }) {
  const { min_price: min, max_price: max, last_price: last } = product;
  if (min == null || max == null) return <span className="text-xs text-slate-500">—</span>;
  const pct = max === min ? 50 : ((last - min) / (max - min)) * 100;
  return (
    <div className="w-36" title={`Pagaste entre ${formatCurrency(min)} y ${formatCurrency(max)}`}>
      <div className="relative h-1.5 rounded-full bg-slate-800">
        <span
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900 bg-indigo-500"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[11px] tabular-nums text-slate-500">
        <span>{formatCurrency(min)}</span>
        <span>{formatCurrency(max)}</span>
      </div>
    </div>
  );
}

function Stat({ label, value, tone, children, className = "" }) {
  return (
    <Card padding="p-4" className={className}>
      <p className="text-xs text-slate-400">{label}</p>
      <div className="flex items-end justify-between gap-3">
        <p className={`text-2xl font-bold tabular-nums ${tone || ""}`}>{value}</p>
        {children}
      </div>
    </Card>
  );
}

function PurchaseProductsPage() {
  const confirm = useConfirm();
  const alert = useAlert();
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [unlinked, setUnlinked] = useState(0);
  const [loading, setLoading] = useState(true);
  const [linking, setLinking] = useState(false);
  const [categorizing, setCategorizing] = useState(false);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [mergingId, setMergingId] = useState(null);
  const [filter, setFilter] = useState(ALL);

  const fetchData = async () => {
    try {
      const [productsData, categoriesData, unlinkedCount] = await Promise.all([
        listPurchaseProducts(),
        listPurchaseCategories(),
        countUnlinkedPurchaseItems(),
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
      setUnlinked(unlinkedCount);
      writeCache(cacheKeys.products, productsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const replaceProduct = (updated) =>
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  const handleLink = async () => {
    setLinking(true);
    try {
      const result = await linkPurchaseItemsToProducts();
      await alert({
        title: "Historial agrupado",
        message: `${result.linked_items} productos de tus carritos agrupados en ${result.created_products} productos nuevos.`,
      });
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo agrupar el historial"));
    } finally {
      setLinking(false);
    }
  };

  const handleCategorize = async () => {
    setCategorizing(true);
    try {
      const result = await categorizePurchaseProducts();
      const lines = [`${result.categorized} productos categorizados.`];
      if (result.new_categories.length > 0) lines.push(`Categorías nuevas: ${result.new_categories.join(", ")}.`);
      if (result.suggestions > 0) lines.push(`${result.suggestions} sugerencias para revisar.`);
      await alert({ title: "Categorización lista", message: lines.join("\n") });
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo categorizar con IA"));
    } finally {
      setCategorizing(false);
    }
  };

  const handleDismiss = async (product) => {
    try {
      replaceProduct(await dismissPurchaseProductSuggestion(product.id));
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo descartar la sugerencia"));
    }
  };

  const handleCategory = async (product, categoryId) => {
    try {
      replaceProduct(await updatePurchaseProduct(product.id, { category_id: categoryId || null }));
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo cambiar la categoría"));
    }
  };

  const handleRename = async (e) => {
    e.preventDefault();
    if (!editingName.trim()) return;
    try {
      replaceProduct(await updatePurchaseProduct(editingId, { name: editingName.trim() }));
      setEditingId(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo renombrar el producto"));
    }
  };

  const handleMerge = async (product, intoId) => {
    const target = products.find((p) => p.id === intoId);
    if (!target) return;
    const ok = await confirm({
      title: `¿Unir "${product.name}" con "${target.name}"?`,
      message: `Sus compras pasan a "${target.name}".`,
      confirmLabel: "Unir",
    });
    if (!ok) return;
    try {
      await mergePurchaseProduct(product.id, intoId);
      setMergingId(null);
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudieron unir los productos"));
    }
  };

  const uncategorized = products.filter((p) => !p.category_id).length;
  const needsReview = (p) => p.suggested_merge_into_id || p.ai_note;
  const toReview = products.filter(needsReview).length;

  // Categories that have products, for the filter pills.
  const usedCategories = useMemo(() => {
    const ids = new Set(products.map((p) => p.category_id).filter(Boolean));
    return categories.filter((c) => ids.has(c.id));
  }, [products, categories]);

  // Most bought first: they are the ones worth keeping tidy.
  const visible = useMemo(
    () =>
      products
        .filter((p) => matchesProduct(p, query))
        .filter((p) =>
          filter === ALL ? true : filter === NONE ? !p.category_id : filter === REVIEW ? needsReview(p) : p.category_id === filter
        )
        .sort((a, b) => (b.times_bought || 0) - (a.times_bought || 0) || a.name.localeCompare(b.name, "es")),
    [products, query, filter]
  );

  const startEdit = (product) => {
    setEditingId(product.id);
    setEditingName(product.name);
  };

  const nameCell = (product) =>
    editingId === product.id ? (
      <form onSubmit={handleRename} className="flex items-center gap-2">
        <input
          type="text"
          value={editingName}
          onChange={(e) => setEditingName(e.target.value)}
          autoFocus
          aria-label="Nombre del producto"
          className={`${INPUT_CLASS} !py-1.5 flex-1`}
        />
        <button type="submit" className="text-sm font-medium text-indigo-300 hover:text-slate-50">Guardar</button>
        <button type="button" onClick={() => setEditingId(null)} className="text-sm text-slate-400 hover:text-slate-50">
          Cancelar
        </button>
      </form>
    ) : (
      <p className="truncate font-semibold">{product.name}</p>
    );

  const hints = (product) => (
    <>
      {product.suggested_merge_into_name && (
        <p className="mt-1.5 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-indigo-500/10 px-3 py-1.5 text-xs text-indigo-300">
          <Icon d={ICONS.sparkle} size={12} />
          ¿Es el mismo producto que "{product.suggested_merge_into_name}"?
          <button onClick={() => handleMerge(product, product.suggested_merge_into_id)} className="font-semibold hover:text-slate-50">
            Unir
          </button>
          <button onClick={() => handleDismiss(product)} className="text-slate-400 hover:text-slate-50">No</button>
        </p>
      )}
      {product.ai_note && !product.suggested_merge_into_name && (
        <p className="mt-1.5 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300">
          <Icon d={ICONS.sparkle} size={12} />
          {product.ai_note}
          <button onClick={() => handleDismiss(product)} className="text-slate-400 hover:text-slate-50">Listo</button>
        </p>
      )}
      {mergingId === product.id && (
        <select
          autoFocus
          defaultValue=""
          onChange={(e) => handleMerge(product, e.target.value)}
          aria-label={`Unir ${product.name} con`}
          className={`${INPUT_CLASS} mt-2 w-full !py-1.5`}
        >
          <option value="" disabled>Unir con…</option>
          {products
            .filter((p) => p.id !== product.id)
            .map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
        </select>
      )}
    </>
  );

  const actions = (product) => (
    <>
      <IconButton d={ICONS.pencil} label={`Renombrar ${product.name}`} onClick={() => startEdit(product)} />
      <IconButton
        d={ICONS.merge}
        label={`Unir ${product.name} con otro producto`}
        onClick={() => setMergingId(mergingId === product.id ? null : product.id)}
      />
    </>
  );

  const pills = [
    [ALL, "Todos"],
    ...(uncategorized ? [[NONE, `Sin categoría · ${uncategorized}`]] : []),
    ...(toReview ? [[REVIEW, `Para revisar · ${toReview}`]] : []),
    ...usedCategories.map((c) => [c.id, c.name]),
  ];

  if (loading) return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader links={PURCHASE_LINKS} />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <Link to="/purchase" className="mb-2 inline-block text-sm font-medium text-slate-400 hover:text-slate-50">← Compras</Link>
        <PageTitle
          title="Productos"
          subtitle="Todo lo que compraste, agrupado. La categoría de un producto se aplica a todas sus compras; si dos son el mismo, unilos."
        />

        {unlinked > 0 && (
          <Card padding="p-4" className="mb-4 flex flex-col gap-3 border-amber-500/40 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-300">Hay {unlinked} productos de carritos anteriores sin agrupar.</p>
            <button
              onClick={handleLink}
              disabled={linking}
              className="shrink-0 rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-50"
            >
              {linking ? "Agrupando…" : "Agrupar historial"}
            </button>
          </Card>
        )}

        <div className="mb-5 grid gap-3 md:grid-cols-3">
          <Stat label="Productos" value={products.length} />
          <Stat
            label="Sin categoría"
            value={uncategorized}
            tone={uncategorized ? "text-amber-300" : ""}
            className={uncategorized ? "border-amber-500/40" : ""}
          >
            {uncategorized > 0 && unlinked === 0 && (
              <button
                onClick={handleCategorize}
                disabled={categorizing}
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 disabled:opacity-50"
              >
                <Icon d={ICONS.sparkle} size={14} />
                {categorizing ? "Categorizando…" : "Categorizar con IA"}
              </button>
            )}
          </Stat>
          <Stat label="Para revisar" value={toReview}>
            {toReview > 0 && (
              <button onClick={() => setFilter(REVIEW)} className="text-sm font-medium text-indigo-300 hover:text-slate-50">
                Ver →
              </button>
            )}
          </Stat>
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-4 text-slate-500 focus-within:border-indigo-500 sm:w-72">
            <Icon d={ICONS.search} size={16} />
            <input
              type="search"
              placeholder="Buscar producto"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent py-2.5 text-sm text-slate-50 placeholder-slate-500 focus:outline-hidden"
            />
          </label>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {pills.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  filter === key ? "border-indigo-500/50 bg-indigo-500/10 text-indigo-300" : "border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {products.length === 0 ? (
          <Card className="text-center text-sm text-slate-400">
            Todavía no hay productos. Se crean solos al agregar cosas al carrito.
          </Card>
        ) : visible.length === 0 ? (
          <Card className="text-center text-sm text-slate-400">Ningún producto coincide.</Card>
        ) : (
          <Card padding="p-0" className="overflow-hidden">
            <table className="hidden w-full text-sm md:table">
              <thead className="text-left text-xs text-slate-500">
                <tr className="border-b border-slate-800">
                  <th className="px-5 py-3 font-medium">Producto</th>
                  <th className="font-medium">Categoría</th>
                  <th className="font-medium">Compras</th>
                  <th className="font-medium">Último precio</th>
                  <th className="font-medium">Rango</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => (
                  <tr key={product.id} className="border-b border-slate-800 align-middle last:border-0">
                    <td className="max-w-sm px-5 py-3">
                      {nameCell(product)}
                      {hints(product)}
                    </td>
                    <td className="pr-3">
                      <CategorySelect product={product} categories={categories} onChange={handleCategory} />
                    </td>
                    <td className="tabular-nums text-slate-400">{product.times_bought}</td>
                    <td className="pr-3 tabular-nums">
                      {product.last_price != null ? (
                        <>
                          <span className="font-semibold">{formatCurrency(product.last_price)}</span>
                          {product.last_store && <span className="block text-xs text-slate-500">en {product.last_store}</span>}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="pr-3">
                      <PriceRange product={product} />
                    </td>
                    <td className="pr-3 text-right whitespace-nowrap">{actions(product)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-slate-800 md:hidden">
              {visible.map((product) => (
                <li key={product.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">{nameCell(product)}</div>
                    {product.last_price != null && editingId !== product.id && (
                      <span className="text-sm font-semibold tabular-nums">{formatCurrency(product.last_price)}</span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <CategorySelect product={product} categories={categories} onChange={handleCategory} />
                    <span className="flex items-center">
                      <span className="mr-1 truncate text-xs text-slate-500">
                        {product.times_bought} {product.times_bought === 1 ? "compra" : "compras"}
                      </span>
                      {actions(product)}
                    </span>
                  </div>
                  {hints(product)}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </main>
    </div>
  );
}

export default PurchaseProductsPage;
