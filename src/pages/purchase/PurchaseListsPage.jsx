import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { listPurchaseLists, createPurchaseList, deletePurchaseList } from "../../api/purchase";
import AppHeader from "../../components/common/AppHeader";
import { useConfirm, useToast } from "../../components/common/Dialogs";
import LoadingScreen from "../../components/common/LoadingScreen";
import {
  BUTTON_CLASS,
  Card,
  Icon,
  ICONS,
  IconButton,
  INPUT_CLASS,
  PageTitle,
  ProgressBar,
  PURCHASE_LINKS,
} from "../../components/common/PageParts";

const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString("es-UY", { day: "numeric", month: "short" });

function ListCard({ list, onDelete }) {
  const total = list.items_count || 0;
  const done = list.checked_count || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const more = total - done - (list.preview?.length || 0);
  return (
    <Card className="relative flex flex-col transition-colors hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <Link to={`/purchase/lists/${list.id}`} className="min-w-0 after:absolute after:inset-0 after:content-['']">
          <p className="truncate font-bold">{list.name}</p>
          <p className="text-xs text-slate-500">Creada el {formatDate(list.created_at)}</p>
        </Link>
        <span className="relative z-10">
          <IconButton d={ICONS.trash} label={`Eliminar ${list.name}`} danger onClick={() => onDelete(list)} />
        </span>
      </div>
      <ul className="mt-3 flex-1 space-y-1.5 text-sm text-slate-400">
        {total === 0 && <li className="text-slate-500">Todavía vacía.</li>}
        {total > 0 && list.preview?.length === 0 && <li className="text-slate-500">Ya está todo en el carrito.</li>}
        {list.preview?.map((name, i) => (
          <li key={i} className="flex items-center gap-2 truncate">
            <span className="h-1 w-1 shrink-0 rounded-full bg-slate-500" />
            {name}
          </li>
        ))}
        {more > 0 && <li className="text-xs text-slate-500">y {more} más</li>}
      </ul>
      {total > 0 && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-400">
            <span>{done} de {total} en el carrito</span>
            <span>{pct}%</span>
          </div>
          <ProgressBar pct={pct} />
        </div>
      )}
    </Card>
  );
}

function PurchaseListsPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchData = async () => {
    try {
      setLists(await listPurchaseLists());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    setCreating(true);
    try {
      const created = await createPurchaseList({ name: newListName.trim() });
      navigate(`/purchase/lists/${created.id}`);
    } catch (err) {
      toast.error("No se pudo crear la lista.");
      setCreating(false);
    }
  };

  const handleDeleteList = async (list) => {
    const ok = await confirm({
      title: `¿Eliminar la lista "${list.name}"?`,
      message: "Se borran también sus productos.",
      confirmLabel: "Eliminar",
      danger: true,
    });
    if (!ok) return;
    try {
      await deletePurchaseList(list.id);
      fetchData();
    } catch (err) {
      toast.error("No se pudo eliminar la lista.");
    }
  };

  if (loading) return <LoadingScreen />;

  const newListForm = (
    <form onSubmit={handleCreateList} className="flex w-full gap-2 sm:w-auto">
      <input
        type="text"
        placeholder="Nombre, ej.: Asado"
        value={newListName}
        onChange={(e) => setNewListName(e.target.value)}
        className={`${INPUT_CLASS} flex-1 sm:w-64`}
        autoFocus
        required
      />
      <button type="submit" disabled={creating} className={BUTTON_CLASS}>
        {creating ? "Creando…" : "Crear"}
      </button>
    </form>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader links={PURCHASE_LINKS} />

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <Link to="/purchase" className="mb-2 inline-block text-sm font-medium text-slate-400 hover:text-slate-50">← Compras</Link>
        <PageTitle title="Listas" subtitle="Anotá lo que necesitás y tachalo en el súper.">
          {showForm ? (
            newListForm
          ) : (
            <button type="button" onClick={() => setShowForm(true)} className={BUTTON_CLASS}>
              <Icon d={ICONS.plus} size={16} /> Nueva lista
            </button>
          )}
        </PageTitle>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {lists.map((list) => (
            <ListCard key={list.id} list={list} onDelete={handleDeleteList} />
          ))}
          {!showForm && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 text-sm font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200"
            >
              <Icon d={ICONS.plus} size={20} />
              {lists.length === 0 ? "Creá tu primera lista" : "Nueva lista"}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default PurchaseListsPage;
