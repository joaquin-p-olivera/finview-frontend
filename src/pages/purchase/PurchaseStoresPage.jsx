import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  listPurchaseStores,
  createPurchaseStore,
  updatePurchaseStore,
  deletePurchaseStore,
  listPurchaseCategories,
  createPurchaseCategory,
  updatePurchaseCategory,
  deletePurchaseCategory,
} from "../../api/purchase";
import { getErrorMessage } from "../../api/client";
import AppHeader from "../../components/common/AppHeader";
import { useConfirm, useToast } from "../../components/common/Dialogs";
import LoadingScreen from "../../components/common/LoadingScreen";
import {
  BUTTON_CLASS,
  Card,
  Icon,
  ICONS,
  IconButton,
  Initial,
  INPUT_CLASS,
  PageTitle,
  PURCHASE_LINKS,
} from "../../components/common/PageParts";
import { useChartTheme } from "../../theme/chartTheme";

// Supermercados and the product categories on one page (/purchase/stores;
// /purchase/categories opens it at #categorias).

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#0ea5e9", "#a855f7"];

const formatCurrency = (value) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 }).format(value);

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
          aria-label={color}
          onClick={() => onChange(color)}
          className={`h-7 w-7 rounded-full ${value === color ? "ring-2 ring-slate-50 ring-offset-2 ring-offset-slate-900" : ""}`}
          style={{ background: ct.color(color) }}
        />
      ))}
    </div>
  );
}

function RenameForm({ value, onChange, onSubmit, onCancel, children }) {
  return (
    <form onSubmit={onSubmit} className="flex-1 space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus
          aria-label="Nombre"
          className={`${INPUT_CLASS} flex-1 !py-1.5`}
        />
        <button type="submit" className="text-sm font-medium text-indigo-300 hover:text-slate-50">Guardar</button>
        <button type="button" onClick={onCancel} className="text-sm text-slate-400 hover:text-slate-50">Cancelar</button>
      </div>
      {children}
    </form>
  );
}

function StoresCard({ stores, reload }) {
  const confirm = useConfirm();
  const toast = useToast();
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await createPurchaseStore({ name: newName.trim() });
      setNewName("");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo agregar el supermercado"));
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (e) => {
    e.preventDefault();
    if (!editingName.trim()) return;
    try {
      await updatePurchaseStore(editingId, { name: editingName.trim() });
      setEditingId(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo renombrar el supermercado"));
    }
  };

  const handleDelete = async (store) => {
    const ok = await confirm({
      title: `¿Eliminar "${store.name}"?`,
      message: "Los carritos anteriores conservan su nombre.",
      confirmLabel: "Eliminar",
      danger: true,
    });
    if (!ok) return;
    try {
      await deletePurchaseStore(store.id);
      reload();
    } catch (err) {
      toast.error("No se pudo eliminar el supermercado.");
    }
  };

  return (
    <Card title="Supermercados" className="min-w-0 self-start">
      <p className="-mt-2 mb-3 text-xs text-slate-500">
        Los que elegís al empezar un carrito. Si renombrás uno, también se renombran sus carritos.
      </p>
      <form onSubmit={handleCreate} className="mb-2 flex gap-2">
        <input
          type="text"
          placeholder="Nuevo supermercado"
          aria-label="Nombre del supermercado"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className={`${INPUT_CLASS} flex-1 !py-2`}
        />
        <button type="submit" disabled={creating || !newName.trim()} className={`${BUTTON_CLASS} !py-2`} aria-label="Agregar">
          <Icon d={ICONS.plus} size={16} /> <span className="hidden sm:inline">Agregar</span>
        </button>
      </form>
      {stores.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">Todavía no hay supermercados.</p>
      ) : (
        <ul>
          {stores.map((store) => (
            <li key={store.id} className="flex items-center gap-3 border-b border-slate-800 py-2.5 last:border-0">
              <Initial text={store.name} className="h-9 w-9" />
              {editingId === store.id ? (
                <RenameForm
                  value={editingName}
                  onChange={setEditingName}
                  onSubmit={handleRename}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{store.name}</p>
                    <p className="text-xs text-slate-500">
                      {store.carts_count
                        ? `${store.carts_count} ${store.carts_count === 1 ? "carrito" : "carritos"}${
                            store.last_cart_total != null ? ` · último ${formatCurrency(store.last_cart_total)}` : ""
                          }`
                        : "Todavía sin carritos"}
                    </p>
                  </div>
                  <IconButton
                    d={ICONS.pencil}
                    label={`Renombrar ${store.name}`}
                    onClick={() => {
                      setEditingId(store.id);
                      setEditingName(store.name);
                    }}
                  />
                  <IconButton d={ICONS.trash} label={`Eliminar ${store.name}`} danger onClick={() => handleDelete(store)} />
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function CategoriesCard({ categories, reload }) {
  const confirm = useConfirm();
  const toast = useToast();
  const ct = useChartTheme();
  const [newCategory, setNewCategory] = useState({ name: "", color: COLORS[0] });
  const [creating, setCreating] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [editing, setEditing] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) return;
    setCreating(true);
    try {
      await createPurchaseCategory({ name: newCategory.name.trim(), color: newCategory.color });
      setNewCategory({ name: "", color: COLORS[(COLORS.indexOf(newCategory.color) + 1) % COLORS.length] });
      setShowColors(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo crear la categoría"));
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing.name.trim()) return;
    try {
      await updatePurchaseCategory(editing.id, { name: editing.name.trim(), color: editing.color });
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo cambiar la categoría"));
    }
  };

  const handleDelete = async (category) => {
    const ok = await confirm({
      title: `¿Eliminar la categoría "${category.name}"?`,
      message: category.products_count ? `Sus ${category.products_count} productos quedan sin categoría.` : undefined,
      confirmLabel: "Eliminar",
      danger: true,
    });
    if (!ok) return;
    try {
      await deletePurchaseCategory(category.id);
      reload();
    } catch (err) {
      toast.error("No se pudo eliminar la categoría.");
    }
  };

  return (
    <Card title="Categorías de productos" className="min-w-0 scroll-mt-24 self-start" id="categorias">
      <p className="-mt-2 mb-3 text-xs text-slate-500">
        Agrupan lo que comprás en el súper. Son aparte de las categorías de la tarjeta.
      </p>
      <form onSubmit={handleCreate} className="mb-2 space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Nueva categoría"
            aria-label="Nombre de la categoría"
            value={newCategory.name}
            onChange={(e) => setNewCategory((c) => ({ ...c, name: e.target.value }))}
            className={`${INPUT_CLASS} flex-1 !py-2`}
          />
          <button
            type="button"
            onClick={() => setShowColors((v) => !v)}
            aria-label="Elegir color"
            aria-expanded={showColors}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-700"
          >
            <span className="h-4 w-4 rounded-full" style={{ background: ct.color(newCategory.color) }} />
          </button>
          <button type="submit" disabled={creating || !newCategory.name.trim()} className={`${BUTTON_CLASS} !py-2`} aria-label="Agregar">
            <Icon d={ICONS.plus} size={16} /> <span className="hidden sm:inline">Agregar</span>
          </button>
        </div>
        {showColors && <ColorPicker value={newCategory.color} onChange={(color) => setNewCategory((c) => ({ ...c, color }))} />}
      </form>
      {categories.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">
          Todavía no hay categorías. También las puede crear la IA desde Productos.
        </p>
      ) : (
        <ul>
          {categories.map((category) => {
            const color = ct.color(category.color || "#6366f1");
            return (
              <li key={category.id} className="flex items-center gap-3 border-b border-slate-800 py-2.5 last:border-0">
                <span
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: `color-mix(in srgb, ${color} 15%, transparent)` }}
                >
                  <span className="h-3 w-3 rounded-full" style={{ background: color }} />
                </span>
                {editing?.id === category.id ? (
                  <RenameForm
                    value={editing.name}
                    onChange={(name) => setEditing((c) => ({ ...c, name }))}
                    onSubmit={handleUpdate}
                    onCancel={() => setEditing(null)}
                  >
                    <ColorPicker value={editing.color} onChange={(c) => setEditing((prev) => ({ ...prev, color: c }))} />
                  </RenameForm>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                        {category.name}
                        {category.created_by_ai && (
                          <span title="Creada por la IA" className="text-indigo-300">
                            <Icon d={ICONS.sparkle} size={12} />
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {category.products_count
                          ? `${category.products_count} ${category.products_count === 1 ? "producto" : "productos"}`
                          : "Sin productos"}
                      </p>
                    </div>
                    <IconButton
                      d={ICONS.pencil}
                      label={`Editar ${category.name}`}
                      onClick={() => setEditing({ id: category.id, name: category.name, color: category.color || COLORS[0] })}
                    />
                    <IconButton d={ICONS.trash} label={`Eliminar ${category.name}`} danger onClick={() => handleDelete(category)} />
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function PurchaseStoresPage() {
  const location = useLocation();
  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadStores = () => listPurchaseStores().then(setStores).catch(console.error);
  const loadCategories = () => listPurchaseCategories().then(setCategories).catch(console.error);

  useEffect(() => {
    Promise.all([loadStores(), loadCategories()]).finally(() => setLoading(false));
  }, []);

  // /purchase/categories lands here with #categorias.
  useEffect(() => {
    if (!loading && location.hash === "#categorias") {
      document.getElementById("categorias")?.scrollIntoView({ block: "start" });
    }
  }, [loading, location.hash]);

  if (loading) return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader links={PURCHASE_LINKS} />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <Link to="/purchase" className="mb-2 inline-block text-sm font-medium text-slate-400 hover:text-slate-50">← Compras</Link>
        <PageTitle title="Supermercados y categorías" subtitle="Lo que usás para ordenar tus compras del súper, en un solo lugar." />
        <div className="grid gap-4 lg:grid-cols-2">
          <StoresCard stores={stores} reload={loadStores} />
          <CategoriesCard categories={categories} reload={loadCategories} />
        </div>
      </main>
    </div>
  );
}

export default PurchaseStoresPage;
