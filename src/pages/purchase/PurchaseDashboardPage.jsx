import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getActiveCart,
  listPurchaseCarts,
  createPurchaseCart,
  listPurchaseLists,
  listPurchaseCategories,
  listPurchaseStores,
} from "../../api/purchase";
import LoadingScreen from "../../components/common/LoadingScreen";
import SyncBanner from "../../components/common/SyncBanner";
import { onOutboxSynced } from "../../offline/outbox";
import {
  applyCartOps,
  cacheKeys,
  pendingCountFor,
  readCache,
  useOutbox,
  writeCache,
} from "../../offline/purchaseOffline";
import AppHeader from "../../components/common/AppHeader";
import { Card, Icon, ICONS, Initial, PageTitle } from "../../components/common/PageParts";
import { useChartTheme } from "../../theme/chartTheme";

const NEW_STORE = "__new__";

function PurchaseDashboardPage() {
  const navigate = useNavigate();
  // The last data the server returned opens the page instantly and without
  // signal; it's refreshed in the background.
  const [cached] = useState(() => readCache(cacheKeys.dashboard));
  const [serverActiveCart, setActiveCart] = useState(cached?.activeCart ?? null);
  const [carts, setCarts] = useState(cached?.carts ?? []);
  const [lists, setLists] = useState(cached?.lists ?? []);
  const [categories, setCategories] = useState(cached?.categories ?? []);
  const [loading, setLoading] = useState(!cached);
  const [stale, setStale] = useState(false);
  const [stores, setStores] = useState(cached?.stores ?? []);
  // Selected store id, or NEW_STORE to type a name that's added to the list.
  const [selectedStore, setSelectedStore] = useState("");
  const [newCartName, setNewCartName] = useState("");
  const [creatingCart, setCreatingCart] = useState(false);
  const { ops } = useOutbox();
  const ct = useChartTheme();

  const activeCart = useMemo(
    () => applyCartOps(serverActiveCart, ops, categories),
    [serverActiveCart, ops, categories]
  );

  const fetchData = async () => {
    try {
      const [active, cartsData, listsData, catsData, storesData] = await Promise.all([
        getActiveCart(),
        listPurchaseCarts(10),
        listPurchaseLists(),
        listPurchaseCategories(),
        listPurchaseStores(),
      ]);
      setActiveCart(active);
      setCarts(cartsData);
      setLists(listsData);
      setCategories(catsData);
      setStores(storesData);
      writeCache(cacheKeys.dashboard, {
        activeCart: active,
        carts: cartsData,
        lists: listsData,
        categories: catsData,
        stores: storesData,
      });
      writeCache(cacheKeys.activeCart, active);
      writeCache(cacheKeys.categories, catsData);
      setStale(false);
    } catch (err) {
      console.error(err);
      setStale(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    return onOutboxSynced(() => fetchData());
  }, []);

  // Without stores yet there's nothing to pick: go straight to typing a name.
  const addingNewStore = stores.length === 0 || selectedStore === NEW_STORE;
  const canCreateCart = addingNewStore ? !!newCartName.trim() : !!selectedStore;

  const handleCreateCart = async (e) => {
    e.preventDefault();
    if (!canCreateCart) return;
    setCreatingCart(true);
    try {
      const newCart = await createPurchaseCart(
        addingNewStore ? { store_name: newCartName.trim() } : { store_id: selectedStore }
      );
      setActiveCart(newCart);
      setSelectedStore("");
      setNewCartName("");
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || "Error al crear carrito");
    } finally {
      setCreatingCart(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("es-UY", {
      style: "currency",
      currency: "UYU",
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString("es-UY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return <LoadingScreen />;
  }

  const formatTime = (dateStr) =>
    new Date(dateStr).toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit" });

  const startedLabel = (dateStr) => {
    if (!dateStr) return "";
    const started = new Date(dateStr);
    const today = new Date();
    return started.toDateString() === today.toDateString()
      ? `empezado hoy ${formatTime(dateStr)}`
      : `empezado el ${formatDate(dateStr)}`;
  };

  const shortcuts = [
    { to: "/purchase/lists", icon: ICONS.list, title: "Listas", subtitle: lists.length ? `${lists.length} ${lists.length === 1 ? "apunte" : "apuntes"}` : "Armá tu lista" },
    { to: "/purchase/products", icon: ICONS.box, title: "Productos", subtitle: "Nombres y categorías" },
    { to: "/purchase/stores", icon: ICONS.store, title: "Supermercados", subtitle: stores.length ? `${stores.length} guardados` : "Tus súper" },
    { to: "/purchase/analysis", icon: ICONS.chart, title: "Análisis", subtitle: "Precios y preguntas" },
  ];
  const completedCarts = carts.filter((c) => !c.is_active);
  const heroInput =
    "min-w-0 flex-1 rounded-full border border-white/25 bg-white/15 px-4 py-2.5 text-sm text-white placeholder-white/60 focus:border-white focus:outline-hidden";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader
        links={[
          { to: "/purchase/lists", label: "Listas" },
          { to: "/purchase/products", label: "Productos" },
          { to: "/purchase/stores", label: "Supermercados" },
          { to: "/purchase/analysis", label: "Análisis" },
        ]}
      />

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <SyncBanner pending={activeCart ? pendingCountFor(ops, activeCart.id) : 0} stale={stale} />

        <PageTitle title="Compras" subtitle="Tu carrito, tus listas y lo que gastás en el súper." />

        {/* Active cart: the highlighted card, since it's what you use at the store */}
        <section className="relative mb-5 overflow-hidden rounded-2xl bg-hero p-6 text-white md:p-7">
          <div className="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full bg-white/[.07]" aria-hidden="true" />
          {activeCart ? (
            <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  Carrito en curso
                </p>
                <p className="mt-4 truncate text-sm text-white/80">
                  {activeCart.store_name || "Sin nombre"}
                  {activeCart.created_at ? ` · ${startedLabel(activeCart.created_at)}` : ""}
                </p>
                <p className="text-[40px] leading-none font-bold tracking-tight tabular-nums md:text-[44px]">
                  {formatCurrency(activeCart.total)}
                </p>
                <p className="mt-2 text-sm text-white/80">
                  {activeCart.items?.length || 0} {activeCart.items?.length === 1 ? "producto" : "productos"}
                </p>
              </div>
              <Link
                to={`/purchase/cart/${activeCart.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#4338ca] hover:bg-white/90"
              >
                <Icon d={ICONS.cart} size={16} />
                Seguir comprando
              </Link>
            </div>
          ) : (
            <div className="relative">
              <p className="text-sm text-white/80">No tenés un carrito abierto</p>
              <p className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">¿Arrancás una compra?</p>
              <form onSubmit={handleCreateCart} className="mt-5 flex flex-wrap gap-3">
                {stores.length > 0 && (
                  <select
                    value={selectedStore}
                    onChange={(e) => setSelectedStore(e.target.value)}
                    aria-label="Supermercado"
                    className={`${heroInput} [&>option]:text-slate-950`}
                  >
                    <option value="" disabled>
                      Elegí el supermercado
                    </option>
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name}
                      </option>
                    ))}
                    <option value={NEW_STORE}>+ Agregar nuevo…</option>
                  </select>
                )}
                {addingNewStore && (
                  <input
                    type="text"
                    placeholder="Nombre del supermercado nuevo"
                    value={newCartName}
                    onChange={(e) => setNewCartName(e.target.value)}
                    autoFocus={stores.length > 0}
                    required
                    className={heroInput}
                  />
                )}
                <button
                  type="submit"
                  disabled={creatingCart || !canCreateCart}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#4338ca] hover:bg-white/90 disabled:opacity-60"
                >
                  <Icon d={ICONS.cart} size={16} />
                  {creatingCart ? "Creando..." : "Iniciar carrito"}
                </button>
              </form>
            </div>
          )}
        </section>

        <nav aria-label="Accesos" className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {shortcuts.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 hover:border-slate-700 light:shadow-xs"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                <Icon d={s.icon} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{s.title}</span>
                <span className="block truncate text-xs text-slate-500">{s.subtitle}</span>
              </span>
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card title="Últimos carritos">
            {completedCarts.length === 0 ? (
              <p className="text-sm text-slate-400">Todavía no terminaste ningún carrito.</p>
            ) : (
              <ul>
                {completedCarts.slice(0, 5).map((cart) => (
                  <li key={cart.id}>
                    <Link
                      to={`/purchase/cart/${cart.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-xl border-b border-slate-800 px-2 py-2.5 last:border-0 hover:bg-slate-800/40"
                    >
                      <Initial text={cart.store_name} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{cart.store_name || "Sin nombre"}</span>
                        <span className="block text-xs text-slate-500">{formatDate(cart.completed_at || cart.created_at)}</span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{formatCurrency(cart.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="space-y-5">
            <Card
              title="Apuntes"
              action={
                <Link to="/purchase/lists" className="text-sm font-medium text-indigo-300 hover:text-indigo-200">
                  Ver todas
                </Link>
              }
            >
              {lists.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No tenés listas.{" "}
                  <Link to="/purchase/lists" className="font-medium text-indigo-300 hover:text-indigo-200">
                    Crear lista
                  </Link>
                </p>
              ) : (
                <ul className="space-y-2">
                  {lists.slice(0, 5).map((list) => (
                    <li key={list.id}>
                      <Link
                        to={`/purchase/lists/${list.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 px-4 py-3 hover:border-slate-700"
                      >
                        <span className="truncate text-sm font-semibold">{list.name}</span>
                        <span className="shrink-0 text-xs text-slate-500">{formatDate(list.created_at)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card
              title="Categorías de productos"
              action={
                <Link to="/purchase/categories" className="text-sm font-medium text-indigo-300 hover:text-indigo-200">
                  Editar
                </Link>
              }
            >
              {categories.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No tenés categorías.{" "}
                  <Link to="/purchase/categories" className="font-medium text-indigo-300 hover:text-indigo-200">
                    Crear categorías
                  </Link>
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <span key={cat.id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200">
                      <span className="h-2 w-2 rounded-full" style={{ background: ct.color(cat.color || "#6366f1") }} />
                      {cat.name}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

export default PurchaseDashboardPage;
