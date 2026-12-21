import { useMemo, useState } from "react";
import { Segmented, INPUT_CLASS, BUTTON_CLASS } from "../common/PageParts";
import { CANCEL_CLASS, Field, MethodInput, Modal } from "./PaymentModals";
import { MONTHS, MONTHS_SHORT, amountInput, apiError, parseAmount, periodLabel, shiftPeriod, todayIso } from "./paymentUtils";

const FREQUENCIES = [
  ["monthly", "Todos los meses"],
  ["every2", "Cada 2 meses"],
  ["every3", "Cada 3 meses"],
  ["yearly", "Una vez al año"],
  ["months", "Meses específicos"],
  ["installments", "En cuotas"],
  ["once", "Una sola vez"],
];

const frequencyOf = (fe) => {
  if (!fe) return "monthly";
  if (fe.installments_total) return "installments";
  if (fe.schedule === "every_n_months") {
    if (fe.interval_months === 12) return "yearly";
    if (fe.interval_months === 3) return "every3";
    return "every2";
  }
  return fe.schedule;
};

const SELECT_CLASS = `${INPUT_CLASS} w-full`;

// First month (from the current one) whose payment date and due date haven't passed yet
const firstUpcomingPeriod = (payDay, before, dueDay) => {
  const today = todayIso();
  const current = today.slice(0, 7);
  const dayOf = (period, day) => {
    const [y, m] = period.split("-").map(Number);
    return `${period}-${String(Math.min(Number(day) || 1, new Date(y, m, 0).getDate())).padStart(2, "0")}`;
  };
  for (let i = 0; i < 3; i += 1) {
    const period = shiftPeriod(current, i);
    const planned = dayOf(before ? shiftPeriod(period, -1) : period, payDay);
    const due = dueDay ? dayOf(period, dueDay) : null;
    if (planned >= today && (!due || due >= today)) return period;
  }
  return shiftPeriod(current, 1);
};

// Options for "Desde": a year back and two years ahead
const periodOptions = (selected) => {
  const current = todayIso().slice(0, 7);
  const list = [];
  for (let i = -12; i <= 24; i += 1) list.push(shiftPeriod(current, i));
  if (selected && !list.includes(selected)) list.unshift(selected);
  return list;
};

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        active ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300" : "border-slate-800 text-slate-400 hover:text-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

function Switch({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-300">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative inline-flex h-6 w-11 shrink-0 rounded-full bg-slate-700 transition peer-checked:bg-indigo-500 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400 [&>span]:left-0.5 peer-checked:[&>span]:left-[22px]">
        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" />
      </span>
      {label}
    </label>
  );
}

// A day of the month, or "Último día del mes" (saved as 31: shorter months use their last day)
function DayInput({ value, onChange, placeholder, label }) {
  const last = value === "31";
  return (
    <div className="flex gap-2">
      {last ? (
        <span className={`${INPUT_CLASS} flex w-full items-center text-slate-200`}>Último día del mes</span>
      ) : (
        <input
          className={`${INPUT_CLASS} w-full min-w-0`}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 2))}
          placeholder={placeholder}
          aria-label={label}
        />
      )}
      <button
        type="button"
        aria-pressed={last}
        onClick={() => onChange(last ? "" : "31")}
        className={`shrink-0 rounded-full border px-3 text-xs font-medium ${
          last ? "border-indigo-400 bg-indigo-500/15 text-indigo-300" : "border-slate-700 text-slate-400 hover:text-slate-50"
        }`}
      >
        Último día
      </button>
    </div>
  );
}

const PAYLOAD_KEYS = [
  "name", "category_id", "kind", "currency", "amount_type", "amount", "schedule", "interval_months", "months",
  "start_period", "end_period", "installments_total", "installments_first", "pay_day", "pay_month_before",
  "due_day", "auto_debit", "payment_method", "reference", "notes", "active",
];

// Body for PUT /fixed-expenses/{id} from what GET returned, with some fields changed
export const fixedExpenseBody = (fe, changes = {}) => {
  const body = {};
  PAYLOAD_KEYS.forEach((k) => {
    body[k] = fe[k];
  });
  return { ...body, ...changes };
};

// Create or edit a fixed expense
export default function FixedExpenseModal({ fixedExpense, categories, methods, onClose, onSave, onDelete, onToggleActive }) {
  const fe = fixedExpense;
  const [name, setName] = useState(fe?.name || "");
  const [categoryId, setCategoryId] = useState(fe?.category_id || "");
  const [kind, setKind] = useState(fe?.kind || "expense");
  const [amountType, setAmountType] = useState(fe?.amount_type || "fixed");
  const [amount, setAmount] = useState(amountInput(fe?.amount));
  const [currency, setCurrency] = useState(fe?.currency || "UYU");
  const [frequency, setFrequency] = useState(frequencyOf(fe));
  const [months, setMonths] = useState(fe?.months || []);
  const [instTotal, setInstTotal] = useState(fe?.installments_total ? String(fe.installments_total) : "");
  const [instFirst, setInstFirst] = useState(fe?.installments_first ? String(fe.installments_first) : "1");
  const [payDay, setPayDay] = useState(fe ? String(fe.pay_day) : "");
  const [dueDay, setDueDay] = useState(fe?.due_day ? String(fe.due_day) : "");
  const [before, setBefore] = useState(fe?.pay_month_before || false);
  const [startTouched, setStartTouched] = useState(!!fe);
  const [start, setStart] = useState(fe?.start_period || "");
  const [autoDebit, setAutoDebit] = useState(fe?.auto_debit || false);
  const [method, setMethod] = useState(fe?.payment_method || "");
  const [reference, setReference] = useState(fe?.reference || "");
  const [notes, setNotes] = useState(fe?.notes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const startPeriod = startTouched ? start : firstUpcomingPeriod(payDay || 1, before, dueDay);
  const startOptions = useMemo(() => periodOptions(startPeriod), [startPeriod]);

  const submit = async () => {
    const value = parseAmount(amount);
    if (!name.trim()) return setError("Falta el nombre.");
    if (Number.isNaN(value) || (value !== null && value < 0)) return setError("El importe no es válido.");
    if (amountType === "fixed" && value === null) return setError("Falta el importe.");
    const pay = Number(payDay);
    if (!Number.isInteger(pay) || pay < 1 || pay > 31) return setError("El día en que lo querés pagar va del 1 al 31.");
    const due = dueDay ? Number(dueDay) : null;
    if (due !== null && (!Number.isInteger(due) || due < 1 || due > 31)) return setError("El día de vencimiento va del 1 al 31.");
    if (frequency === "months" && months.length === 0) return setError("Elegí al menos un mes.");
    const total = Number(instTotal);
    const first = Number(instFirst || 1);
    if (frequency === "installments" && (!Number.isInteger(total) || total < 1)) return setError("Falta la cantidad de cuotas.");
    if (frequency === "installments" && (!Number.isInteger(first) || first < 1 || first > total)) return setError("La cuota del primer mes no es válida.");

    const scheduleBody =
      frequency === "every2" ? { schedule: "every_n_months", interval_months: 2 }
      : frequency === "every3" ? { schedule: "every_n_months", interval_months: 3 }
      : frequency === "yearly" ? { schedule: "every_n_months", interval_months: 12 }
      : frequency === "months" ? { schedule: "months", months }
      : frequency === "once" ? { schedule: "once" }
      : { schedule: "monthly" };

    const body = {
      ...(fe ? fixedExpenseBody(fe) : { active: true, end_period: null }),
      name: name.trim(),
      category_id: categoryId || null,
      kind,
      currency,
      amount_type: amountType,
      amount: value,
      interval_months: 1,
      months: null,
      ...scheduleBody,
      start_period: startPeriod,
      installments_total: frequency === "installments" ? total : null,
      installments_first: frequency === "installments" ? first : null,
      pay_day: pay,
      pay_month_before: before,
      due_day: due,
      auto_debit: autoDebit,
      payment_method: method.trim() || null,
      reference: reference.trim() || null,
      notes: notes.trim() || null,
    };
    setSaving(true);
    setError("");
    try {
      await onSave(body);
    } catch (err) {
      setError(apiError(err, "No se pudo guardar el gasto fijo"));
      setSaving(false);
    }
  };

  return (
    <Modal
      wide
      title={fe ? "Editar gasto fijo" : "Nuevo gasto fijo"}
      subtitle={fe ? "Los cambios se aplican a los pagos pendientes desde este mes. Los ya pagados no cambian." : "Algo que pagás todos los meses o cada tanto."}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          {fe && (
            <div className="flex gap-2 sm:mr-auto">
              <button type="button" className={CANCEL_CLASS} onClick={() => onToggleActive(fe)}>
                {fe.active ? "Pausar" : "Reactivar"}
              </button>
              <button type="button" className={`${CANCEL_CLASS} text-red-400`} onClick={() => onDelete(fe)}>
                Eliminar
              </button>
            </div>
          )}
          <button type="button" className={CANCEL_CLASS} onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" disabled={saving} className={BUTTON_CLASS}>
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nombre" className="sm:col-span-2">
          <input className={`${INPUT_CLASS} w-full`} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Alquiler, luz, tarjeta…" />
        </Field>
        <Field label="Categoría">
          <select className={SELECT_CLASS} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Sin categoría</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-300">Tipo</span>
          <Segmented label="Tipo" options={[["expense", "Gasto"], ["card_payment", "Pago de tarjeta"]]} value={kind} onChange={setKind} />
          {kind === "card_payment" && <p className="mt-1.5 text-xs text-slate-500">Pagar el estado de cuenta: los consumos ya están en tus transacciones.</p>}
        </div>

        <div className="rounded-xl border border-slate-800 p-4 sm:col-span-2">
          <p className="mb-3 text-sm font-semibold">Importe</p>
          <Segmented label="Importe" options={[["fixed", "Fijo (cambia cada tanto)"], ["variable", "Cambia cada mes"]]} value={amountType} onChange={setAmountType} />
          <div className="mt-4 grid grid-cols-[1fr_7rem] gap-4">
            <Field
              label={amountType === "fixed" ? "Importe" : "Importe estimado"}
              hint={amountType === "fixed" ? "Si cambia, al pagar te ofrecemos usar el nuevo." : "Opcional. Al pagar se precarga el último que pagaste."}
            >
              <input className={`${INPUT_CLASS} w-full tabular-nums`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Moneda">
              <select className={SELECT_CLASS} value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="UYU">UYU</option>
                <option value="USD">USD</option>
              </select>
            </Field>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 p-4 sm:col-span-2">
          <p className="mb-3 text-sm font-semibold">Cuándo se paga</p>
          <div className="flex flex-wrap gap-1.5">
            {FREQUENCIES.map(([key, label]) => (
              <Chip key={key} active={frequency === key} onClick={() => setFrequency(key)}>
                {label}
              </Chip>
            ))}
          </div>
          {frequency === "months" && (
            <div className="mt-3 grid grid-cols-6 gap-1.5">
              {MONTHS_SHORT.map((label, i) => (
                <Chip key={label} active={months.includes(i + 1)} onClick={() => setMonths((ms) => (ms.includes(i + 1) ? ms.filter((m) => m !== i + 1) : [...ms, i + 1].sort((a, b) => a - b)))}>
                  {label}
                </Chip>
              ))}
            </div>
          )}
          {frequency === "installments" && (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Field label="Cantidad de cuotas">
                <input className={`${INPUT_CLASS} w-full`} inputMode="numeric" value={instTotal} onChange={(e) => setInstTotal(e.target.value.replace(/\D/g, ""))} placeholder="60" />
              </Field>
              <Field label="Cuota del primer mes" hint="Ej. 16 si ya pagaste 15.">
                <input className={`${INPUT_CLASS} w-full`} inputMode="numeric" value={instFirst} onChange={(e) => setInstFirst(e.target.value.replace(/\D/g, ""))} />
              </Field>
            </div>
          )}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field group label="Día en que lo querés pagar" hint={payDay === "31" ? "En cada mes, su último día." : "Si el mes es más corto, el último día."}>
              <DayInput value={payDay} onChange={setPayDay} placeholder="30" label="Día en que lo querés pagar" />
            </Field>
            <Field group label="Día de vencimiento" hint="Opcional. La fecha límite de la factura.">
              <DayInput value={dueDay} onChange={setDueDay} placeholder="10" label="Día de vencimiento" />
            </Field>
            <Field label={frequency === "once" ? "Mes" : "Desde"} hint="El mes que cubre el primer pago.">
              <select
                className={SELECT_CLASS}
                value={startPeriod}
                onChange={(e) => {
                  setStartTouched(true);
                  setStart(e.target.value);
                }}
              >
                {startOptions.map((p) => (
                  <option key={p} value={p}>
                    {periodLabel(p)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex flex-col justify-end gap-3 pb-1">
              <Switch checked={before} onChange={setBefore} label="Lo pago el mes anterior al que cubre" />
              <Switch checked={autoDebit} onChange={setAutoDebit} label="Se debita solo" />
            </div>
          </div>
          {before && (
            <p className="mt-2 text-xs text-slate-500">
              Ej.: el pago de {MONTHS[Number(startPeriod.slice(5)) - 1]} lo hacés {payDay === "31" ? "el último día" : `el ${payDay || "…"}`} de {MONTHS[(Number(startPeriod.slice(5)) + 10) % 12]}.
            </p>
          )}
        </div>

        <Field group label="Dónde lo pagás">
          <MethodInput value={method} onChange={setMethod} methods={methods} />
        </Field>
        <Field label="N.º de cuenta o referencia" hint="Opcional. Se guarda cifrado.">
          <input className={`${INPUT_CLASS} w-full`} value={reference} onChange={(e) => setReference(e.target.value)} maxLength={200} />
        </Field>
        <Field label="Notas" className="sm:col-span-2">
          <input className={`${INPUT_CLASS} w-full`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Opcional" />
        </Field>
        {error && <p className="text-sm text-red-400 sm:col-span-2">{error}</p>}
      </div>
    </Modal>
  );
}
