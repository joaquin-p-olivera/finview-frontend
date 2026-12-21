import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../components/common/AppHeader";
import { Card, Icon, ICONS, IconButton, PageTitle, ProgressBar, Segmented, BUTTON_CLASS } from "../components/common/PageParts";
import { useToast } from "../components/common/Dialogs";
import { useChartTheme } from "../theme/chartTheme";
import { listCategories } from "../api/categories";
import {
  createFixedExpense,
  getMonthPayments,
  listFixedExpenses,
  payPayment,
  unpayPayment,
  updatePayment,
} from "../api/fixedExpenses";
import { EditMonthModal, PayModal } from "../components/payments/PaymentModals";
import FixedExpenseModal from "../components/payments/FixedExpenseModal";
import {
  apiError,
  dateParts,
  daysUntil,
  formatMoney,
  longDate,
  periodLabel,
  shiftPeriod,
  shortDate,
} from "../components/payments/paymentUtils";
import { appHref, isPhone, openApp, paymentApp } from "../components/payments/paymentApps";
import mercadoPagoPath from "../components/payments/logos/mercadoPagoPath";
import santanderFlame from "../components/payments/logos/santander-flame.png";
import suciveSPath, { SUCIVE_S_VIEWBOX } from "../components/payments/logos/suciveSPath";

/*
  Pagos: the payments of a month, from the user's gastos fijos.
  "Pagar" is the date the user plans to pay it; "Vence", the bill's due date.
  The month is the one the payment covers (January's rent may be paid on 30/12).
*/

const SECONDARY_BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-4 text-sm font-medium text-slate-300 hover:text-slate-50";

function Tag({ children, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-800 text-slate-300",
    amber: "bg-amber-500/15 text-amber-300",
    red: "bg-red-500/15 text-red-400",
    emerald: "bg-emerald-500/15 text-emerald-400",
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

function DueTag({ payment }) {
  if (!payment.due_date) return null;
  if (payment.status !== "pending") return <Tag>Vence {shortDate(payment.due_date)}</Tag>;
  const days = daysUntil(payment.due_date);
  if (days < 0) return <Tag tone="red">Venció el {shortDate(payment.due_date)}</Tag>;
  if (days === 0) return <Tag tone="red">Vence hoy</Tag>;
  if (days <= 3) return <Tag tone="amber">Vence {days === 1 ? "mañana" : `en ${days} días`}</Tag>;
  return <Tag>Vence {shortDate(payment.due_date)}</Tag>;
}

function RowMenu({ payment, onPayWithDetails, onEdit, onSkip, onRestore, onUnpay }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const items =
    payment.status === "pending"
      ? [["Marcar pagado con detalles…", onPayWithDetails], ["Editar este mes…", onEdit], ["No corresponde este mes", onSkip]]
      : payment.status === "paid"
        ? [["Desmarcar como pagado", onUnpay], ["Editar este mes…", onEdit]]
        : [["Volver a pendiente", onRestore]];

  return (
    <div ref={ref} className="relative">
      <IconButton d="M5 12h.01M12 12h.01M19 12h.01" label={`Más acciones para ${payment.name}`} onClick={() => setOpen((o) => !o)} />
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-60 rounded-xl border border-slate-800 bg-slate-900 p-1 shadow-lg">
          {items.map(([label, action]) => (
            <button
              key={label}
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                action(payment);
              }}
              className="flex w-full rounded-lg px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
            >
              {label}
            </button>
          ))}
          <Link role="menuitem" to={`/payments/fixed?edit=${payment.fixed_expense_id}`} className="flex rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
            Editar gasto fijo…
          </Link>
        </div>
      )}
    </div>
  );
}

// The round brand mark of the app (or website) where a payment is made
function BrandMark({ app, className = "h-6 w-6" }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full text-white ${className}`} style={{ background: app.color }}>
      {app.key === "mercadopago" && (
        <svg viewBox="0 0 24 24" className="h-[72%] w-[72%]" fill="currentColor" aria-hidden="true">
          <path d={mercadoPagoPath} />
        </svg>
      )}
      {(app.key === "appSantander" || app.key === "pagosSantander") && <img src={santanderFlame} alt="" className="h-[55%] w-auto" />}
      {app.key === "sucive" && (
        <svg viewBox={SUCIVE_S_VIEWBOX} className="h-[68%] w-[68%]" fill="currentColor" aria-hidden="true">
          <path d={suciveSPath} />
        </svg>
      )}
    </span>
  );
}

// "Pagar ↗": opens the app (or website) where this payment is made
function OpenAppLink({ app, className = "" }) {
  return (
    <a
      href={appHref(app)}
      onClick={(e) => openApp(app, e)}
      {...(isPhone() ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      aria-label={`Pagar en ${app.label}`}
      title={`Pagar en ${app.label}`}
      className={`shrink-0 items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 pl-0.5 pr-2.5 font-semibold text-slate-200 hover:border-indigo-400 hover:text-slate-50 ${className}`}
    >
      <BrandMark app={app} className="h-[calc(100%-4px)] aspect-square" />
      Pagar
      <Icon d="M7 17 17 7M9 7h8v8" size={11} className="text-slate-500" />
    </a>
  );
}

function PaymentRow({ payment, busy, onCheck, ...actions }) {
  const ct = useChartTheme();
  const paid = payment.status === "paid";
  const skipped = payment.status === "skipped";
  const planned = dateParts(payment.planned_date);
  const amount = paid ? payment.amount : payment.expected_amount;
  const lateToPay = payment.status === "pending" && daysUntil(payment.planned_date) < 0;
  const app = payment.status === "pending" ? paymentApp(payment.payment_method) : null;

  return (
    <li className={`flex items-center gap-3 px-4 py-3 md:gap-4 md:px-5 ${paid || skipped ? "opacity-70" : ""}`}>
      <button
        type="button"
        onClick={() => onCheck(payment)}
        disabled={busy || skipped}
        aria-label={paid ? `Desmarcar ${payment.name}` : `Marcar ${payment.name} como pagado`}
        aria-pressed={paid}
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 disabled:opacity-50 ${
          paid ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-600 text-transparent hover:border-indigo-400 hover:text-indigo-400"
        }`}
      >
        <Icon d={ICONS.check} size={15} className="stroke-[2.6]" />
      </button>
      <div className="hidden w-12 shrink-0 text-center leading-tight sm:block">
        <p className={`text-[10px] font-semibold uppercase tracking-wide ${lateToPay ? "text-amber-300" : "text-indigo-300"}`}>Pagar</p>
        <p className="text-lg font-bold tabular-nums">{planned.day}</p>
        <p className="text-[11px] text-slate-500">
          {planned.weekday} · {planned.month}
        </p>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-2 font-semibold ${paid || skipped ? "text-slate-400 line-through decoration-slate-600" : ""}`}>
          <span className="truncate">{payment.name}</span>
          {payment.installment_num && (
            <span className="shrink-0 text-xs font-medium text-slate-500">
              {payment.installment_num}
              {payment.installments_total ? `/${payment.installments_total}` : ""}
            </span>
          )}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
          <span className="sm:hidden">Pagar {shortDate(payment.planned_date)} ·</span>
          {payment.category_name && (
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ct.color(payment.category_color || "#6366f1") }} />
              {payment.category_name}
            </span>
          )}
          {payment.payment_method && (
            <span>
              {payment.category_name && <span className="hidden sm:inline">· </span>}
              {payment.payment_method}
            </span>
          )}
          {!paid && !skipped && <DueTag payment={payment} />}
          {paid && payment.paid_on && <Tag tone="emerald">Pagado el {shortDate(payment.paid_on)}</Tag>}
          {skipped && <Tag>No corresponde este mes</Tag>}
          {!paid && !skipped && payment.auto_debit && <Tag>Se debita solo</Tag>}
          {payment.notes && <span className="truncate italic">{payment.notes}</span>}
        </div>
      </div>
      <div className="hidden w-28 shrink-0 justify-end sm:flex">{app && <OpenAppLink app={app} className="inline-flex h-8 text-xs" />}</div>
      <div className="w-28 shrink-0 text-right sm:w-32">
        <p className="font-semibold tabular-nums">
          {amount === null || amount === undefined ? (
            <span className="text-slate-500">—</span>
          ) : (
            <>
              {payment.estimated && <span className="mr-0.5 text-slate-500">≈</span>}
              {formatMoney(amount, payment.currency)}
            </>
          )}
        </p>
        <p className="text-[11px] text-slate-500">{payment.amount_type === "fixed" ? "Fijo" : "Variable"}</p>
        {app && <OpenAppLink app={app} className="mt-1.5 inline-flex h-7 text-xs sm:hidden" />}
      </div>
      <RowMenu payment={payment} {...actions} />
    </li>
  );
}

function Hero({ data, period, onMonth }) {
  const totals = data?.summary.totals || [];
  const main = totals.find((t) => t.currency === "UYU") || totals[0];
  const others = totals.filter((t) => t !== main);
  const s = data?.summary;
  const pct = s && s.count ? (s.paid_count / s.count) * 100 : 0;
  return (
    <section className="relative flex flex-col overflow-hidden rounded-2xl bg-hero p-6 text-white md:p-7 lg:col-span-2">
      <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/[.07]" aria-hidden="true" />
      <div className="relative flex items-center justify-between">
        <button type="button" onClick={() => onMonth(-1)} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Mes anterior">
          <Icon d="m15 6-6 6 6 6" size={16} />
        </button>
        <p className="text-sm font-semibold" aria-live="polite">
          {period ? periodLabel(period) : "…"}
        </p>
        <button type="button" onClick={() => onMonth(1)} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Mes siguiente">
          <Icon d="m9 6 6 6-6 6" size={16} />
        </button>
      </div>
      <div className="relative mt-5 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-white/80">{s && s.pending_count === 0 && s.count > 0 ? "Pagaste todo este mes" : "Te falta pagar"}</p>
          <p className="mt-1 text-[40px] font-bold leading-none tracking-tight tabular-nums md:text-[48px]">
            {main ? `${main.pending_total > 0 ? "≈ " : ""}${formatMoney(main.pending_total, main.currency, true)}` : formatMoney(0, "UYU")}
          </p>
          {main && (
            <p className="mt-3 text-sm text-white/80">
              Pagaste <span className="font-semibold text-white">{formatMoney(main.paid_total, main.currency, true)}</span> de ≈ {formatMoney(main.expected_total, main.currency, true)}
            </p>
          )}
          {others.map((t) => (
            <p key={t.currency} className="mt-1 text-sm text-white/80">
              Y en {t.currency}: faltan {formatMoney(t.pending_total, t.currency)} de {formatMoney(t.expected_total, t.currency)}
            </p>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm md:gap-x-8">
          <div>
            <p className="text-white/70">Pagados</p>
            <p className="text-lg font-semibold tabular-nums">
              {s ? s.paid_count : 0} de {s ? s.count : 0}
            </p>
          </div>
          {s?.next_planned_date && (
            <div>
              <p className="text-white/70">Próximo a pagar</p>
              <p className="text-lg font-semibold">{longDate(s.next_planned_date)}</p>
            </div>
          )}
          {s?.next_due_date && (
            <div>
              <p className="text-white/70">Próximo vencimiento</p>
              <p className="text-lg font-semibold">{longDate(s.next_due_date)}</p>
            </div>
          )}
        </div>
      </div>
      <div className="relative mt-6 h-2 rounded-full bg-white/20 lg:mt-auto">
        <div className="h-2 rounded-full bg-white transition-all" style={{ width: `${pct}%` }} />
      </div>
    </section>
  );
}

function PaymentsPage() {
  const toast = useToast();
  const [period, setPeriod] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [paying, setPaying] = useState(null);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [categories, setCategories] = useState([]);
  const [fixedExpenses, setFixedExpenses] = useState(null);

  const load = useCallback(async (p) => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await getMonthPayments(p);
      setData(result);
      setPeriod(result.period);
    } catch (err) {
      setLoadError(apiError(err, "No se pudieron cargar los pagos"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(null);
    listFixedExpenses().then(setFixedExpenses).catch(() => setFixedExpenses([]));
    listCategories().then(setCategories).catch(() => {});
  }, [load]);

  const methods = useMemo(() => {
    const set = new Set();
    (fixedExpenses || []).forEach((f) => f.payment_method && set.add(f.payment_method));
    (data?.payments || []).forEach((p) => p.payment_method && set.add(p.payment_method));
    return [...set].sort();
  }, [fixedExpenses, data]);

  const replacePayment = (updated) =>
    setData((d) => (d ? { ...d, payments: d.payments.map((p) => (p.id === updated.id ? updated : p)) } : d));

  // Totals and counts come from the API: reload quietly after a change
  const refresh = () => getMonthPayments(period).then(setData).catch(() => {});

  const doPay = async (payment, body) => {
    const updated = await payPayment(payment.id, body);
    replacePayment(updated);
    setPaying(null);
    refresh();
  };

  const onCheck = async (payment) => {
    if (payment.status === "paid") {
      setBusyId(payment.id);
      try {
        replacePayment(await unpayPayment(payment.id));
        refresh();
      } catch (err) {
        toast.error(apiError(err, "No se pudo desmarcar"));
      } finally {
        setBusyId(null);
      }
      return;
    }
    // A fixed amount needs no questions: paid today, as expected
    if (payment.amount_type === "fixed" && payment.expected_amount !== null) {
      setBusyId(payment.id);
      try {
        await doPay(payment, { amount: payment.expected_amount });
        toast.success(`${payment.name}: pagado.`);
      } catch (err) {
        toast.error(apiError(err, "No se pudo marcar como pagado"));
      } finally {
        setBusyId(null);
      }
      return;
    }
    setPaying(payment);
  };

  const setStatus = async (payment, status) => {
    setBusyId(payment.id);
    try {
      replacePayment(await updatePayment(payment.id, { status }));
      refresh();
    } catch (err) {
      toast.error(apiError(err, "No se pudo cambiar"));
    } finally {
      setBusyId(null);
    }
  };

  const saveMonth = async (payment, body) => {
    replacePayment(await updatePayment(payment.id, body));
    setEditing(null);
    refresh();
  };

  const createFixed = async (body) => {
    await createFixedExpense(body);
    setCreating(false);
    toast.success("Gasto fijo guardado.");
    listFixedExpenses().then(setFixedExpenses).catch(() => {});
    load(period);
  };

  const payments = data?.payments || [];
  const pending = payments.filter((p) => p.status === "pending");
  const done = payments.filter((p) => p.status !== "pending");
  const shownPending = filter === "paid" ? [] : pending;
  const shownDone = filter === "pending" ? [] : done;
  const byMethod = data?.summary.by_method || [];
  const maxMethod = Math.max(0, ...byMethod.map((m) => m.pending_total));
  const noFixed = fixedExpenses !== null && fixedExpenses.length === 0;

  const rowProps = {
    onCheck,
    onPayWithDetails: setPaying,
    onEdit: setEditing,
    onSkip: (p) => setStatus(p, "skipped"),
    onRestore: (p) => setStatus(p, "pending"),
    onUnpay: onCheck,
  };

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-10">
        <PageTitle title="Pagos" subtitle="Lo que tenés que pagar cada mes, y lo que ya pagaste.">
          <Link to="/payments/fixed" className={SECONDARY_BUTTON}>
            Mis gastos fijos
          </Link>
          <button type="button" onClick={() => setCreating(true)} className={BUTTON_CLASS.replace("py-2.5", "h-9 py-0")}>
            <Icon d={ICONS.plus} size={16} /> Nuevo gasto fijo
          </button>
        </PageTitle>

        {noFixed ? (
          <Card className="text-center">
            <p className="text-lg font-bold">Todavía no tenés gastos fijos</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Cargá lo que pagás todos los meses o cada tanto (alquiler, la luz, la tarjeta…) y acá vas a ver cada mes qué te falta pagar, con un check para marcar lo que ya pagaste.
            </p>
            <button type="button" onClick={() => setCreating(true)} className={`${BUTTON_CLASS} mt-5`}>
              <Icon d={ICONS.plus} size={16} /> Nuevo gasto fijo
            </button>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <Hero data={data} period={period} onMonth={(n) => period && load(shiftPeriod(period, n))} />
              <Card title="Por pagar, según dónde pagás" className="hidden lg:block">
                {byMethod.length === 0 ? (
                  <p className="text-sm text-slate-400">{pending.length ? "Sin forma de pago cargada." : "Nada pendiente este mes."}</p>
                ) : (
                  <ul className="space-y-3.5">
                    {byMethod.slice(0, 6).map((m) => (
                      <li key={`${m.payment_method}-${m.currency}`}>
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="truncate text-slate-300">{m.payment_method}</span>
                          <span className="font-semibold tabular-nums">{formatMoney(m.pending_total, m.currency)}</span>
                        </div>
                        <ProgressBar pct={maxMethod ? (m.pending_total / maxMethod) * 100 : 0} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <div className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-3">
              <Segmented label="Mostrar" options={[["all", "Todos"], ["pending", "Por pagar"], ["paid", "Pagados"]]} value={filter} onChange={setFilter} />
              <p className="text-xs text-slate-500">«Pagar» es cuándo pensás pagarlo; «Vence», la fecha límite. El mes es el que cubre el pago.</p>
            </div>

            {loadError ? (
              <Card className="text-center text-sm text-red-400">
                {loadError}
                <button type="button" onClick={() => load(period)} className="ml-3 text-indigo-300 underline">
                  Reintentar
                </button>
              </Card>
            ) : loading && !data ? (
              <p className="py-6 text-center text-slate-400">Cargando…</p>
            ) : payments.length === 0 ? (
              <Card className="text-center text-sm text-slate-400">
                {data?.generated ? "No hay pagos para este mes." : "No hay pagos guardados de este mes."}
              </Card>
            ) : (
              <Card padding="p-0" className={`overflow-visible ${loading ? "opacity-60" : ""}`}>
                {shownPending.length > 0 && (
                  <>
                    <h2 className="border-b border-slate-800 px-4 py-3 text-sm font-bold md:px-5">Por pagar · {pending.length}</h2>
                    <ul className="divide-y divide-slate-800">
                      {shownPending.map((p) => (
                        <PaymentRow key={p.id} payment={p} busy={busyId === p.id} {...rowProps} />
                      ))}
                    </ul>
                  </>
                )}
                {shownDone.length > 0 && (
                  <>
                    <h2 className={`border-b border-slate-800 px-4 py-3 text-sm font-bold md:px-5 ${shownPending.length ? "border-t" : ""}`}>Pagados · {done.filter((p) => p.status === "paid").length}</h2>
                    <ul className="divide-y divide-slate-800">
                      {shownDone.map((p) => (
                        <PaymentRow key={p.id} payment={p} busy={busyId === p.id} {...rowProps} />
                      ))}
                    </ul>
                  </>
                )}
                {shownPending.length === 0 && shownDone.length === 0 && (
                  <p className="px-5 py-6 text-center text-sm text-slate-400">{filter === "paid" ? "Todavía no pagaste nada este mes." : "No te falta pagar nada este mes."}</p>
                )}
                {data.not_due.length > 0 && (
                  <p className="border-t border-slate-800 px-4 py-3 text-xs text-slate-500 md:px-5">
                    No corresponden este mes:{" "}
                    {data.not_due
                      .map((n) => (n.next_period ? `${n.name} (próximo: ${periodLabel(n.next_period).toLowerCase()})` : n.name))
                      .join(", ")}
                    .
                  </p>
                )}
              </Card>
            )}
          </>
        )}
      </main>

      {paying && <PayModal payment={paying} methods={methods} onClose={() => setPaying(null)} onPay={doPay} />}
      {editing && <EditMonthModal payment={editing} onClose={() => setEditing(null)} onSave={saveMonth} />}
      {creating && (
        <FixedExpenseModal categories={categories} methods={methods} onClose={() => setCreating(false)} onSave={createFixed} />
      )}
    </>
  );
}

export default PaymentsPage;
