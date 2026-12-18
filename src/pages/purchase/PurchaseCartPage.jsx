import { useState, useEffect, useMemo } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useChartTheme } from "../../theme/chartTheme";
import {
  getPurchaseCart,
  completeCart,
  listPurchaseCategories,
  listPurchaseProducts,
} from "../../api/purchase";
import { suggestProducts } from "./productSearch";
import { getErrorMessage } from "../../api/client";
import LoadingScreen from "../../components/common/LoadingScreen";
import SyncBanner from "../../components/common/SyncBanner";
import { useAlert, useConfirm, useToast } from "../../components/common/Dialogs";
import { flushOutbox, getOutboxState, onOutboxOpSent, onOutboxSynced } from "../../offline/outbox";
import {
  applyCartOps,
  cacheKeys,
  pendingCountFor,
  queueAddCartItem,
  queueDeleteCartItem,
  queueUpdateCartItem,
  readCache,
  useOutbox,
  writeCache,
} from "../../offline/purchaseOffline";

// Category chip: a tint of the category color with the color as text, or
// solid when selected (to pick the category of the next product).
// `shade` (from useChartTheme) darkens the color in light mode so the text reads on white.
function chipStyle(color, selected = false, shade = (x) => x) {
  const c = shade(/^#[0-9a-f]{6}$/i.test(color || "") ? color : "#6366f1");
  return selected
    ? { backgroundColor: c, color: "#fff" }
    : { backgroundColor: `${c}26`, color: c, boxShadow: `inset 0 0 0 1px ${c}40` };
}

function PurchaseCartPage() {
  const confirm = useConfirm();
  const alert = useAlert();
  const toast = useToast();
  const ct = useChartTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  // The last copy the server returned opens the page instantly, even without
  // signal; it's refreshed in the background.
  const [serverCart, setServerCart] = useState(() => readCache(cacheKeys.cart(id)));
  const [categories, setCategories] = useState(() => readCache(cacheKeys.categories) || []);
  const [loading, setLoading] = useState(() => !readCache(cacheKeys.cart(id)));
  const [stale, setStale] = useState(false);
  const [products, setProducts] = useState(() => readCache(cacheKeys.products) || []);
  const emptyItem = { product_name: "", product_id: null, price: "", quantity: 1, category_id: "" };
  const [newItem, setNewItem] = useState(emptyItem);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [completing, setCompleting] = useState(false);
  const { ops } = useOutbox();

  // What the user sees: the server's cart plus every change not sent yet.
  const cart = useMemo(() => applyCartOps(serverCart, ops, categories), [serverCart, ops, categories]);
  const pending = pendingCountFor(ops, id);

  const fetchProducts = async () => {
    try {
      const data = await listPurchaseProducts();
      setProducts(data);
      writeCache(cacheKeys.products, data);
    } catch (err) {
      // Suggestions are optional: keep the cached ones.
      console.error(err);
    }
  };

  const fetchData = async ({ initial = false } = {}) => {
    fetchProducts();
    try {
      const [cartData, catsData] = await Promise.all([
        getPurchaseCart(id),
        listPurchaseCategories(),
      ]);
      setServerCart(cartData);
      setCategories(catsData);
      writeCache(cacheKeys.cart(id), cartData);
      writeCache(cacheKeys.categories, catsData);
      setStale(false);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 404) {
        writeCache(cacheKeys.cart(id), null);
        navigate("/purchase");
        return;
      }
      // Without a saved copy there's nothing to show; with one, keep working
      // from it.
      if (initial && !readCache(cacheKeys.cart(id))) navigate("/purchase");
      else setStale(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData({ initial: true });
    // Each change the server accepts becomes part of the saved copy right
    // away, so it doesn't flicker while the rest of the queue is sent...
    const offSent = onOutboxOpSent((op, data) => {
      if (op.cartId !== id) return;
      setServerCart((prev) => {
        const sentOp = op.kind === "cart-add" && data ? { ...op, data: { ...op.data, ...data } } : op;
        const next = applyCartOps(prev, [sentOp], readCache(cacheKeys.categories));
        if (!next) return next;
        const saved = { ...next, items: next.items.map(({ pending, ...item }) => item) };
        writeCache(cacheKeys.cart(id), saved);
        return saved;
      });
    });
    // ...and once the whole queue is sent, reload the server's version.
    const offSynced = onOutboxSynced(() => fetchData());
    return () => {
      offSent();
      offSynced();
    };
  }, [id]);

  const handleAddItem = (e) => {
    e.preventDefault();
    // An empty price falls back to the product's last price (the placeholder).
    const price = newItem.price !== "" ? newItem.price : selectedProduct?.last_price;
    if (!newItem.product_name || price == null || price === "") return;

    queueAddCartItem(id, {
      product_name: newItem.product_name,
      price: parseFloat(price),
      quantity: parseInt(newItem.quantity) || 1,
      category_id: newItem.category_id || null,
      ...(newItem.product_id ? { product_id: newItem.product_id } : {}),
    });
    setNewItem(emptyItem);
    setShowSuggestions(false);
  };

  const suggestions = newItem.product_id ? [] : suggestProducts(products, newItem.product_name);
  const selectedProduct = products.find((p) => p.id === newItem.product_id);

  const pickProduct = (product) => {
    setNewItem((p) => ({ ...p, product_name: product.name, product_id: product.id }));
    setShowSuggestions(false);
  };

  const handleUpdateItem = (item, updates) => {
    queueUpdateCartItem(id, item.id, updates, updates.product_name || item.product_name);
    setEditingItem(null);
  };

  const handleDeleteItem = async (item) => {
    const ok = await confirm({
      title: `¿Eliminar ${item.product_name ? `"${item.product_name}"` : "este producto"} del carrito?`,
      confirmLabel: "Eliminar",
      danger: true,
    });
    if (!ok) return;
    queueDeleteCartItem(id, item.id, item.product_name);
  };

  const handleComplete = async () => {
    const ok = await confirm({
      title: "¿Finalizar este carrito?",
      message: "Ya no vas a poder agregar ni editar productos.",
      confirmLabel: "Finalizar",
    });
    if (!ok) return;
    setCompleting(true);
    try {
      // Everything added in the store has to reach the server before the
      // cart is closed.
      await flushOutbox();
      if (pendingCountFor(getOutboxState().ops, id) > 0) {
        await alert({
          title: "Faltan productos por enviar",
          message:
            "Todavía hay productos sin enviar al servidor. Quedan guardados en el teléfono; finalizá el carrito cuando haya conexión.",
        });
        return;
      }
      await completeCart(id);
      writeCache(cacheKeys.cart(id), null);
      navigate("/purchase");
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo finalizar el carrito."));
    } finally {
      setCompleting(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("es-UY", {
      style: "currency",
      currency: "UYU",
      minimumFractionDigits: 2,
    }).format(value);
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (!cart) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-50 flex items-center justify-center">
        <p>Carrito no encontrado</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="flex items-center justify-between gap-3 px-4 pt-4 md:px-6 md:pt-5">
        <Link
          to="/purchase"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-400 hover:text-slate-50"
        >
          <span aria-hidden="true">←</span> Compras
        </Link>
        {cart.is_active ? (
          <button
            onClick={handleComplete}
            disabled={completing}
            className="hidden rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 md:inline-flex"
          >
            {completing ? "Finalizando..." : "Finalizar compra"}
          </button>
        ) : (
          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">
            Completado
          </span>
        )}
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-5 pb-8 md:px-6">
        <div className="mb-5">
          <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">{cart.store_name || "Carrito de compras"}</h1>
          <p className="mt-1 text-sm text-slate-400">{cart.items?.length || 0} productos</p>
        </div>
        <SyncBanner pending={pending} stale={stale} />

        {/* Add Item Form */}
        {cart.is_active && (
        <form onSubmit={handleAddItem} className="mb-5 rounded-2xl border border-slate-800 bg-slate-900 light:shadow-xs p-6">
          <h2 className="mb-4 text-base font-bold">Agregar producto</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="relative col-span-2">
              <input
                type="text"
                placeholder="Producto"
                value={newItem.product_name}
                onChange={(e) => {
                  setNewItem((p) => ({ ...p, product_name: e.target.value, product_id: null }));
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                // Delayed so a tap on a suggestion lands before the list closes.
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                autoComplete="off"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden"
                required
              />
              {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-lg">
                  {suggestions.map((product) => (
                    <li key={product.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickProduct(product)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-slate-800"
                      >
                        <span className="truncate">
                          {product.name}
                          {product.category_name && (
                            <span className="ml-2 text-xs text-slate-400">{product.category_name}</span>
                          )}
                        </span>
                        {product.last_price != null && (
                          <span className="shrink-0 text-xs text-slate-400">
                            {formatCurrency(product.last_price)}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {selectedProduct?.category_name && !newItem.category_id && (
                <p className="mt-1 text-xs text-slate-400">Categoría: {selectedProduct.category_name}</p>
              )}
            </div>
            <input
              type="number"
              placeholder={
                selectedProduct?.last_price != null
                  ? `Último: ${selectedProduct.last_price}`
                  : "Precio"
              }
              step="0.01"
              value={newItem.price}
              onChange={(e) => setNewItem((p) => ({ ...p, price: e.target.value }))}
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden"
              required={selectedProduct?.last_price == null}
            />
            <input
              type="number"
              placeholder="Cant"
              min="1"
              value={newItem.quantity}
              onChange={(e) => setNewItem((p) => ({ ...p, quantity: e.target.value }))}
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden"
            />
            <button
              type="submit"
              className="col-span-2 rounded-full bg-indigo-500 px-4 py-2.5 sm:col-span-1 text-sm font-medium text-white hover:bg-indigo-400"
            >
              Agregar
            </button>
          </div>
          {categories.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setNewItem((p) => ({ ...p, category_id: cat.id }))}
                  aria-pressed={newItem.category_id === cat.id}
                  className="rounded-full px-2.5 py-1 text-xs font-medium transition"
                  style={chipStyle(cat.color, newItem.category_id === cat.id, ct.color)}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </form>
        )}

        {/* Items List */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 light:shadow-xs overflow-hidden">
          {cart.items?.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              No hay productos en el carrito
            </div>
          ) : (
            <ul className="divide-y divide-slate-800">
              {cart.items?.map((item) => (
                <li key={item.id} className="flex items-center justify-between p-4">
                  {editingItem === item.id ? (
                    <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:flex sm:items-center">
                      <input
                        type="text"
                        aria-label="Producto"
                        defaultValue={item.product_name}
                        id={`edit-name-${item.id}`}
                        className="col-span-2 min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm sm:flex-1 sm:py-1"
                      />
                      <input
                        type="number"
                        defaultValue={item.price}
                        step="0.01"
                        aria-label="Precio"
                        id={`edit-price-${item.id}`}
                        className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm sm:w-24 sm:py-1"
                      />
                      <input
                        type="number"
                        defaultValue={item.quantity}
                        min="1"
                        aria-label="Cantidad"
                        id={`edit-qty-${item.id}`}
                        className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm sm:w-16 sm:py-1"
                      />
                      <button
                        onClick={() => handleUpdateItem(item, {
                          product_name: document.getElementById(`edit-name-${item.id}`).value,
                          price: parseFloat(document.getElementById(`edit-price-${item.id}`).value),
                          quantity: parseInt(document.getElementById(`edit-qty-${item.id}`).value),
                        })}
                        className="rounded-full bg-emerald-600 px-3 py-2 text-sm sm:py-1 sm:text-xs"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={() => setEditingItem(null)}
                        className="rounded-lg bg-slate-700 px-3 py-2 text-sm sm:py-1 sm:text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{item.product_name}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400">
                          {item.category_name && (
                            <span
                              className="rounded-full px-2 py-0.5 text-xs font-medium"
                              style={chipStyle(categories.find(c => c.name === item.category_name)?.color, false, ct.color)}
                            >
                              {item.category_name}
                            </span>
                          )}
                          <span className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
                            <span className="rounded-full border border-current px-1.5 text-xs leading-5">x{item.quantity}</span>
                            {item.quantity > 1 && <span>{formatCurrency(item.price)} c/u</span>}
                          </span>
                          {item.pending && (
                            <span className="text-xs text-amber-300">Sin enviar</span>
                          )}
                        </div>
                      </div>
                      <div className="ml-3 flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                        <p className="font-semibold tabular-nums">{formatCurrency(item.price * item.quantity)}</p>
                        {cart.is_active && (
                          <div className="flex gap-3 sm:gap-4">
                            <button
                              onClick={() => setEditingItem(item.id)}
                              className="text-sm text-slate-400 hover:text-slate-50"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => handleDeleteItem(item)}
                              className="text-sm text-red-400 hover:text-red-300"
                            >
                              Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Total: the page's highlighted card. On phones it stays at the bottom with "Finalizar". */}
        <div className="sticky bottom-3 mt-5 flex items-center justify-between gap-4 rounded-2xl bg-hero p-5 text-white shadow-lg shadow-indigo-950/30 md:static md:p-6 md:shadow-none">
          <div>
            <p className="text-sm text-white/80">Total</p>
            <p className="text-3xl font-bold tabular-nums md:text-4xl">{formatCurrency(cart.total)}</p>
          </div>
          {cart.is_active && (
            <button
              onClick={handleComplete}
              disabled={completing}
              className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#4338ca] hover:bg-white/90 disabled:opacity-60 md:hidden"
            >
              {completing ? "Finalizando..." : "Finalizar"}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default PurchaseCartPage;
