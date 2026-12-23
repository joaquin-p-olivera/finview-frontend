import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AppHeader from "../components/common/AppHeader";
import { Card, Icon, ICONS, PageTitle, BUTTON_CLASS } from "../components/common/PageParts";
import { useConfirm, useToast } from "../components/common/Dialogs";
import { useChartTheme } from "../theme/chartTheme";
import { listCategories } from "../api/categories";
import { createFixedExpense, deleteFixedExpense, listFixedExpenses, updateFixedExpense } from "../api/fixedExpenses";
import FixedExpenseModal, { fixedExpenseBody } from "../components/payments/FixedExpenseModal";
import { apiError, daysLabel, formatMoney, periodLabel, scheduleLabel } from "../components/payments/paymentUtils";

/*
  Mis gastos fijos: what the user pays every month or every so often. Each
  month's list in Pagos is built from these.
*/

function FixedRow({ fe, onEdit }) {
  const ct = useChartTheme();
  const shownAmount = fe.amount_type === "variable" ? fe.last_paid_amount ?? fe.amount : fe.amount;
  return (
    <li>
      <button
        type="button"
        onClick={() => onEdit(fe)}
        className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 text-left hover:bg-slate-800/40 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto_auto]"
      >
        <div className="col-start-1 row-start-1 min-w-0 md:col-start-auto md:row-start-auto">
          <p className="truncate font-semibold">{fe.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
            {fe.category_name ? (
              <>
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ct.color(fe.category_color || "#6366f1") }} />
                {fe.category_name}
              </>
            ) : (
              "Sin categoría"
            )}
          </p>
        </div>
        <div className="col-span-2 col-start-1 row-start-2 min-w-0 text-xs text-slate-400 md:col-span-1 md:col-start-auto md:row-start-auto md:text-sm">
          <p className="text-slate-300">
            {scheduleLabel(fe)}
            {fe.auto_debit ? " · se debita solo" : ""}
          </p>
          <p>{daysLabel(fe)}</p>
          {fe.active && fe.next_period && <p className="text-xs text-slate-500">Próximo: {periodLabel(fe.next_period).toLowerCase()}</p>}
          {fe.active && !fe.next_period && <p className="text-xs text-amber-300">Ya no genera pagos</p>}
        </div>
        <div className="hidden min-w-0 text-sm text-slate-400 md:block">
          <p className="truncate text-slate-300">{fe.payment_method || "—"}</p>
          {fe.reference && <p className="truncate text-xs">{fe.reference}</p>}
        </div>
        <div className="col-start-2 row-start-1 text-right md:col-start-auto md:row-start-auto">
          <p className="font-semibold tabular-nums">
            {shownAmount === null || shownAmount === undefined ? (
              <span className="text-slate-500">—</span>
            ) : (
              <>
                {fe.amount_type === "variable" && <span className="mr-0.5 text-slate-500">≈</span>}
                {formatMoney(shownAmount, fe.currency)}
              </>
            )}
          </p>
          <p className="text-[11px] text-slate-500">{fe.amount_type === "fixed" ? "Importe fijo" : "Cambia cada mes"}</p>
        </div>
        <span className="hidden h-8 w-8 items-center justify-center rounded-full text-slate-400 md:inline-flex" aria-hidden="true">
          <Icon d={ICONS.pencil} size={16} />
        </span>
      </button>
    </li>
  );
}

function FixedExpensesPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // { fe } (fe null = new)

  const load = useCallback(async () => {
    try {
      setItems(await listFixedExpenses());
      setError("");
    } catch (err) {
      setError(apiError(err, "No se pudieron cargar los gastos fijos"));
    }
  }, []);

  useEffect(() => {
    load();
    listCategories().then(setCategories).catch(() => {});
  }, [load]);

  // /payments/fixed?edit=<id> (from Pagos) opens that one
  useEffect(() => {
    const id = params.get("edit");
    if (id && items) {
      const fe = items.find((f) => f.id === id);
      if (fe) setModal({ fe });
      setParams({}, { replace: true });
    }
  }, [params, items, setParams]);

  const methods = useMemo(() => [...new Set((items || []).map((f) => f.payment_method).filter(Boolean))].sort(), [items]);

  const groups = useMemo(() => {
    const active = (items || []).filter((f) => f.active);
    return [
      ["Gastos", active.filter((f) => f.kind !== "card_payment")],
      ["Pagos de tarjeta", active.filter((f) => f.kind === "card_payment")],
    ].filter(([, list]) => list.length);
  }, [items]);
  const paused = (items || []).filter((f) => !f.active);

  const save = async (body) => {
    if (modal.fe) await updateFixedExpense(modal.fe.id, body);
    else await createFixedExpense(body);
    setModal(null);
    toast.success("Gasto fijo guardado.");
    load();
  };

  const toggleActive = async (fe) => {
    try {
      await updateFixedExpense(fe.id, fixedExpenseBody(fe, { active: !fe.active }));
      setModal(null);
      toast.success(fe.active ? `${fe.name}: pausado. Ya no genera pagos nuevos.` : `${fe.name}: reactivado.`);
      load();
    } catch (err) {
      toast.error(apiError(err, "No se pudo cambiar"));
    }
  };

  const remove = async (fe) => {
    const ok = await confirm({
      title: `¿Eliminar ${fe.name}?`,
      message: fe.has_payments
        ? "Tiene pagos hechos, así que lo vamos a pausar para no perder esa historia: deja de generar pagos nuevos."
        : "Se borra junto con sus pagos pendientes.",
      confirmLabel: fe.has_payments ? "Pausar" : "Eliminar",
      danger: !fe.has_payments,
    });
    if (!ok) return;
    try {
      const result = await deleteFixedExpense(fe.id);
      setModal(null);
      toast.success(result.paused ? `${fe.name}: pausado.` : `${fe.name}: eliminado.`);
      load();
    } catch (err) {
      toast.error(apiError(err, "No se pudo eliminar"));
    }
  };

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-10">
        <PageTitle title="Mis gastos fijos" subtitle="Lo que pagás todos los meses o cada tanto. Cada mes se arma la lista de Pagos con esto.">
          <Link to="/payments" className="inline-flex h-9 items-center rounded-full border border-slate-800 bg-slate-900 px-4 text-sm font-medium text-slate-300 hover:text-slate-50">
            Volver a Pagos
          </Link>
          <button type="button" onClick={() => setModal({ fe: null })} className={BUTTON_CLASS.replace("py-2.5", "h-9 py-0")}>
            <Icon d={ICONS.plus} size={16} /> Nuevo gasto fijo
          </button>
        </PageTitle>

        {error ? (
          <Card className="text-center text-sm text-red-400">{error}</Card>
        ) : items === null ? (
          <p className="py-6 text-center text-slate-400">Cargando…</p>
        ) : items.length === 0 ? (
          <Card className="text-center text-sm text-slate-400">Todavía no tenés gastos fijos. Creá el primero con «Nuevo gasto fijo».</Card>
        ) : (
          <div className="space-y-5">
            {groups.map(([title, list]) => (
              <Card key={title} title={`${title} · ${list.length}`} padding="p-0" className="overflow-hidden [&>div]:px-5 [&>div]:pt-4">
                <ul className="divide-y divide-slate-800">
                  {list.map((fe) => (
                    <FixedRow key={fe.id} fe={fe} onEdit={(f) => setModal({ fe: f })} />
                  ))}
                </ul>
              </Card>
            ))}
            {paused.length > 0 && (
              <Card title="Pausados" action={<span className="text-xs text-slate-500">No generan pagos nuevos; su historia queda</span>}>
                <ul className="space-y-2">
                  {paused.map((fe) => (
                    <li key={fe.id} className="flex items-center justify-between gap-3 text-sm text-slate-400">
                      <span className="min-w-0 truncate">
                        {fe.name}
                        {fe.payment_method ? ` · ${fe.payment_method}` : ""}
                      </span>
                      <button type="button" onClick={() => toggleActive(fe)} className="shrink-0 rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800">
                        Reactivar
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        )}
      </main>

      {modal && (
        <FixedExpenseModal
          fixedExpense={modal.fe}
          categories={categories}
          methods={methods}
          onClose={() => setModal(null)}
          onSave={save}
          onDelete={remove}
          onToggleActive={toggleActive}
        />
      )}
    </>
  );
}

export default FixedExpensesPage;
