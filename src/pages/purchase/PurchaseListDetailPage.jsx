import { useState, useEffect, useMemo } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  getPurchaseList,
  addListItem,
  deleteListItem,
  getActiveCart,
} from "../../api/purchase";
import AppHeader from "../../components/common/AppHeader";
import { useAlert, useToast } from "../../components/common/Dialogs";
import LoadingScreen from "../../components/common/LoadingScreen";
import {
  BUTTON_CLASS,
  Card,
  Icon,
  ICONS,
  IconButton,
  INPUT_CLASS,
  PURCHASE_LINKS,
} from "../../components/common/PageParts";
import { useChartTheme } from "../../theme/chartTheme";
import SyncBanner from "../../components/common/SyncBanner";
import { getErrorMessage } from "../../api/client";
import { onOutboxOpSent, onOutboxSynced } from "../../offline/outbox";
import {
  applyListOps,
  cacheKeys,
  queueAddCartItem,
  queueUpdateListItem,
  readCache,
  useOutbox,
  writeCache,
} from "../../offline/purchaseOffline";

const NO_CATEGORY = "Otros";

// Items grouped by the category of the product with the same name (the
// backend looks it up); items never bought go last, under "Otros".
const groupItems = (items) => {
  const groups = new Map();
  for (const item of items) {
    const name = item.category_name || NO_CATEGORY;
    if (!groups.has(name)) groups.set(name, { name, color: item.category_color, items: [] });
    groups.get(name).items.push(item);
  }
  return [...groups.values()].sort((a, b) =>
    a.name === NO_CATEGORY ? 1 : b.name === NO_CATEGORY ? -1 : a.name.localeCompare(b.name, "es")
  );
};

function ItemRow({ item, onToggle, onDelete }) {
  return (
    <li className={`flex items-center gap-3 py-2.5 ${item.is_checked ? "opacity-55" : ""}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={item.is_checked}
        aria-label={item.is_checked ? `Desmarcar ${item.product_name}` : `Agregar ${item.product_name} al carrito`}
        onClick={() => onToggle(item)}
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          item.is_checked ? "bg-indigo-500 text-white" : "border-2 border-slate-600 hover:border-indigo-400"
        }`}
      >
        {item.is_checked && <Icon d={ICONS.check} size={14} />}
      </button>
      <span className={`min-w-0 flex-1 text-sm font-medium ${item.is_checked ? "line-through" : ""}`}>
        {item.product_name}
      </span>
      {item.quantity && (
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-300">
          x{item.quantity}
        </span>
      )}
      <IconButton d={ICONS.x} label={`Quitar ${item.product_name}`} onClick={() => onDelete(item.id)} />
    </li>
  );
}

function PurchaseListDetailPage() {
  const alert = useAlert();
  const toast = useToast();
  const { id } = useParams();
  const navigate = useNavigate();
  // Saved copies open the list without signal; see PurchaseCartPage.
  const [serverList, setServerList] = useState(() => readCache(cacheKeys.list(id)));
  const [loading, setLoading] = useState(() => !readCache(cacheKeys.list(id)));
  const [stale, setStale] = useState(false);
  const [newItem, setNewItem] = useState({ product_name: "", quantity: "" });
  const [adding, setAdding] = useState(false);
  const [activeCart, setActiveCart] = useState(() => readCache(cacheKeys.activeCart));
  const [modalItem, setModalItem] = useState(null);
  const [modalData, setModalData] = useState({ price: "", quantity: 1 });
  const { ops } = useOutbox();
  const ct = useChartTheme();

  const list = useMemo(() => applyListOps(serverList, ops), [serverList, ops]);
  const pending = ops.filter((op) => op.listId === id || (activeCart && op.cartId === activeCart.id)).length;

  const fetchData = async () => {
    try {
      const listData = await getPurchaseList(id);
      setServerList(listData);
      writeCache(cacheKeys.list(id), listData);
      setStale(false);
      const cartData = await getActiveCart().catch(() => undefined);
      if (cartData !== undefined) {
        setActiveCart(cartData);
        writeCache(cacheKeys.activeCart, cartData);
      }
    } catch (err) {
      console.error(err);
      if (err.response?.status === 404 || !readCache(cacheKeys.list(id))) {
        writeCache(cacheKeys.list(id), null);
        navigate("/purchase/lists");
      } else {
        setStale(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const offSent = onOutboxOpSent((op) => {
      if (op.kind !== "list-update" || op.listId !== id) return;
      setServerList((prev) => {
        const next = applyListOps(prev, [op]);
        if (!next) return next;
        const saved = { ...next, items: next.items.map(({ pending, ...item }) => item) };
        writeCache(cacheKeys.list(id), saved);
        return saved;
      });
    });
    const offSynced = onOutboxSynced(() => fetchData());
    return () => {
      offSent();
      offSynced();
    };
  }, [id]);

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newItem.product_name.trim()) return;
    
    setAdding(true);
    try {
      await addListItem(id, {
        product_name: newItem.product_name.trim(),
        quantity: newItem.quantity ? parseInt(newItem.quantity) : null,
      });
      setNewItem({ product_name: "", quantity: "" });
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al agregar item"));
    } finally {
      setAdding(false);
    }
  };

  const handleOpenModal = (item) => {
    if (!activeCart) {
      alert({ title: "No hay un carrito en curso", message: "Empezá uno en Compras para ir sumando los productos de la lista." });
      return;
    }
    if (item.is_checked) {
      queueUpdateListItem(id, item.id, { is_checked: false }, item.product_name);
      return;
    }
    setModalItem(item);
    setModalData({ price: "", quantity: item.quantity || 1 });
  };

  // Queued like the cart page's adds, so it works without signal: the product
  // goes into the active cart and the list item is ticked.
  const handleAddToCartSingle = () => {
    if (!modalData.price || !modalData.quantity) return;
    queueAddCartItem(activeCart.id, {
      product_name: modalItem.product_name,
      price: parseFloat(modalData.price),
      quantity: parseInt(modalData.quantity),
      category_id: null,
    });
    queueUpdateListItem(id, modalItem.id, { is_checked: true }, modalItem.product_name);
    setModalItem(null);
  };

  const handleDeleteItem = async (itemId) => {
    try {
      await deleteListItem(id, itemId);
      fetchData();
    } catch (err) {
      toast.error("No se pudo eliminar el producto.");
    }
  };

  const items = list?.items || [];
  const checkedCount = items.filter((i) => i.is_checked).length;
  const totalCount = items.length;
  const groups = useMemo(() => groupItems(items), [items]);

  if (loading) {
    return <LoadingScreen />;
  }

  if (!list) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-50">
        <p>Lista no encontrada</p>
      </div>
    );
  }

  const pct = totalCount ? (checkedCount / totalCount) * 100 : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader links={PURCHASE_LINKS} />

      <main className="mx-auto max-w-3xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <SyncBanner pending={pending} stale={stale} />
        <Link to="/purchase/lists" className="mb-2 inline-block text-sm font-medium text-slate-400 hover:text-slate-50">← Listas</Link>

        <div className="relative mb-5 overflow-hidden rounded-2xl bg-hero p-5 text-white md:p-6">
          <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-white/10" aria-hidden="true" />
          <p className="relative text-sm text-white/80">Lista</p>
          <h1 className="relative text-[26px] font-bold tracking-tight md:text-[30px]">{list.name}</h1>
          {totalCount > 0 && (
            <>
              <div className="relative mt-4 flex items-center justify-between text-sm">
                <span>{checkedCount} de {totalCount} en el carrito</span>
                <span className="font-semibold">
                  {checkedCount === totalCount ? "¡Listo!" : `Faltan ${totalCount - checkedCount}`}
                </span>
              </div>
              <div className="relative mt-2 h-2 rounded-full bg-white/20">
                <div className="h-2 rounded-full bg-white" style={{ width: `${pct}%` }} />
              </div>
            </>
          )}
          <div className="relative mt-4">
            {activeCart ? (
              <Link
                to={`/purchase/cart/${activeCart.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#4338ca]"
              >
                <Icon d={ICONS.cart} size={16} /> Ir al carrito
              </Link>
            ) : (
              <Link
                to="/purchase"
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#4338ca]"
              >
                <Icon d={ICONS.cart} size={16} /> Empezar un carrito
              </Link>
            )}
          </div>
        </div>

        <form onSubmit={handleAddItem} className="mb-5 flex gap-2">
          <input
            type="text"
            placeholder="Agregar producto"
            aria-label="Producto"
            value={newItem.product_name}
            onChange={(e) => setNewItem((p) => ({ ...p, product_name: e.target.value }))}
            className={`${INPUT_CLASS} flex-1`}
            required
          />
          <input
            type="number"
            placeholder="1"
            aria-label="Cantidad"
            min="1"
            value={newItem.quantity}
            onChange={(e) => setNewItem((p) => ({ ...p, quantity: e.target.value }))}
            className={`${INPUT_CLASS} w-16 text-center`}
          />
          <button type="submit" disabled={adding} className={BUTTON_CLASS} aria-label="Agregar">
            <Icon d={ICONS.plus} size={16} />
            <span className="hidden sm:inline">{adding ? "Agregando…" : "Agregar"}</span>
          </button>
        </form>

        {totalCount === 0 ? (
          <Card className="text-center text-sm text-slate-400">No hay productos en esta lista. Agregá uno arriba.</Card>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <Card key={group.name} padding="px-4 pt-3 pb-1 md:px-5">
                <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-400 uppercase">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: group.color ? ct.color(group.color) : "var(--color-slate-600)" }}
                  />
                  {group.name}
                </p>
                <ul className="divide-y divide-slate-800">
                  {group.items.map((item) => (
                    <ItemRow key={item.id} item={item} onToggle={handleOpenModal} onDelete={handleDeleteItem} />
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </main>

      {modalItem && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h3 className="text-lg font-bold">Agregar al carrito</h3>
            <p className="mb-4 text-sm text-slate-400">{modalItem.product_name}</p>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-slate-400">
                Precio
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={modalData.price}
                  onChange={(e) => setModalData((p) => ({ ...p, price: e.target.value }))}
                  className={`${INPUT_CLASS} mt-1 w-full`}
                  placeholder="0,00"
                  autoFocus
                />
              </label>
              <label className="text-sm text-slate-400">
                Cantidad
                <input
                  type="number"
                  min="1"
                  value={modalData.quantity}
                  onChange={(e) => setModalData((p) => ({ ...p, quantity: e.target.value }))}
                  className={`${INPUT_CLASS} mt-1 w-full`}
                />
              </label>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setModalItem(null)}
                className="flex-1 rounded-full border border-slate-700 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button onClick={handleAddToCartSingle} disabled={!modalData.price} className={`${BUTTON_CLASS} flex-1`}>
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseListDetailPage;
