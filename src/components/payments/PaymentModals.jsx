import { useEffect, useId, useRef, useState } from "react";
import { Icon, ICONS, IconButton, INPUT_CLASS, BUTTON_CLASS } from "../common/PageParts";
import { amountInput, apiError, formatMoney, parseAmount, todayIso } from "./paymentUtils";
import { APP_METHODS, appMethodLabel } from "./paymentApps";

export const CANCEL_CLASS =
  "rounded-full border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 sm:py-2";

// Bottom sheet on phones, centered dialog on larger screens (same look as Dialogs.jsx)
export function Modal({ title, subtitle, onClose, children, footer, wide, onSubmit }) {
  const titleId = useId();
  const panel = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const first = panel.current?.querySelector("input, select, textarea");
    first?.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-3 light:bg-black/40 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit?.();
        }}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:p-6 ${wide ? "sm:max-w-2xl" : "sm:max-w-md"}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
          </div>
          <IconButton d={ICONS.x} label="Cerrar" onClick={onClose} />
        </div>
        {children}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
      </form>
    </div>
  );
}

export function Field({ label, hint, children, className = "", group = false }) {
  // group: a <div> instead of a <label>, for fields with more than one control
  const Tag = group ? "div" : "label";
  return (
    <Tag className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </Tag>
  );
}

const OTHER = "__other";

// "Dónde lo pagás": a dropdown with the apps that get a "Pagar" button, the
// other methods the user already used, and "Otro…" to type a new one
export function MethodInput({ value, onChange, methods }) {
  const others = [...new Set(methods.filter((m) => m && !appMethodLabel(m)))].sort((a, b) => a.localeCompare(b, "es"));
  const known = !value || appMethodLabel(value) || others.includes(value);
  const [typing, setTyping] = useState(!known);
  const selected = typing ? OTHER : appMethodLabel(value) || value || "";

  const choose = (option) => {
    if (option === OTHER) {
      setTyping(true);
      onChange("");
    } else {
      setTyping(false);
      onChange(option);
    }
  };

  return (
    <div className="space-y-2">
      <select className={`${INPUT_CLASS} w-full`} value={selected} onChange={(e) => choose(e.target.value)}>
        <option value="">Sin especificar</option>
        <optgroup label="Con botón para pagar">
          {APP_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </optgroup>
        {others.length > 0 && (
          <optgroup label="Otros que usaste">
            {others.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </optgroup>
        )}
        <option value={OTHER}>Otro…</option>
      </select>
      {typing && (
        <input
          className={`${INPUT_CLASS} w-full`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={80}
          placeholder="Transferencia, débito automático…"
          aria-label="Otra forma de pago"
          autoFocus
        />
      )}
    </div>
  );
}

// Mark one payment as paid, with the amount, date, where and receipt
export function PayModal({ payment, methods, onClose, onPay }) {
  const [amount, setAmount] = useState(amountInput(payment.expected_amount));
  const [paidOn, setPaidOn] = useState(todayIso());
  const [method, setMethod] = useState(payment.payment_method || "");
  const [receipt, setReceipt] = useState("");
  const [updateFixed, setUpdateFixed] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const parsed = parseAmount(amount);
  const changedFixed =
    payment.amount_type === "fixed" && parsed !== null && !Number.isNaN(parsed) && payment.expected_amount !== null && Math.abs(parsed - payment.expected_amount) > 0.004;

  const submit = async () => {
    if (parsed === null || Number.isNaN(parsed) || parsed < 0) {
      setError("Ingresá el importe que pagaste.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onPay(payment, {
        amount: parsed,
        paid_on: paidOn || null,
        payment_method: method,
        receipt_ref: receipt,
        update_fixed_amount: changedFixed && updateFixed,
      });
    } catch (err) {
      setError(apiError(err, "No se pudo marcar como pagado"));
      setSaving(false);
    }
  };

  const [year, month] = payment.period.split("-");
  return (
    <Modal
      title="Marcar como pagado"
      subtitle={`${payment.name}${payment.installment_num ? ` · cuota ${payment.installment_num}${payment.installments_total ? ` de ${payment.installments_total}` : ""}` : ""} · ${new Date(Number(year), Number(month) - 1, 1).toLocaleDateString("es-UY", { month: "long", year: "numeric" })}`}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={CANCEL_CLASS} onClick={onClose}>
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 sm:py-2"
          >
            <Icon d={ICONS.check} size={16} />
            {saving ? "Guardando…" : "Pagado"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label={`Importe pagado (${payment.currency})`}
          hint={payment.estimated && payment.expected_amount !== null ? `Estimado a partir del último pago: ${formatMoney(payment.expected_amount, payment.currency)}` : undefined}
        >
          <input className={`${INPUT_CLASS} w-full tabular-nums`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        {changedFixed && (
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm">
            <p className="text-amber-300">Es distinto al importe fijo ({formatMoney(payment.expected_amount, payment.currency)}).</p>
            <label className="mt-2 flex items-center gap-2 text-slate-300">
              <input type="checkbox" checked={updateFixed} onChange={(e) => setUpdateFixed(e.target.checked)} className="h-4 w-4 accent-indigo-500" />
              Usar {formatMoney(parsed, payment.currency)} de ahora en adelante
            </label>
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Fecha de pago">
            <input type="date" className={`${INPUT_CLASS} w-full`} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
          </Field>
          <Field group label="Dónde lo pagaste">
            <MethodInput value={method} onChange={setMethod} methods={methods} />
          </Field>
        </div>
        <Field label="Comprobante" hint="Opcional, ej. n.º de transferencia.">
          <input className={`${INPUT_CLASS} w-full`} value={receipt} onChange={(e) => setReceipt(e.target.value)} maxLength={120} />
        </Field>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
    </Modal>
  );
}

// Change only this month: dates, expected amount, notes
export function EditMonthModal({ payment, onClose, onSave }) {
  const [planned, setPlanned] = useState(payment.planned_date);
  const [due, setDue] = useState(payment.due_date || "");
  const [expected, setExpected] = useState(amountInput(payment.expected_amount));
  const [notes, setNotes] = useState(payment.notes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const value = parseAmount(expected);
    if (Number.isNaN(value)) {
      setError("El importe no es válido.");
      return;
    }
    if (!planned) {
      setError("Falta la fecha en que lo querés pagar.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(payment, { planned_date: planned, due_date: due || null, expected_amount: value, notes });
    } catch (err) {
      setError(apiError(err, "No se pudo guardar"));
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Editar este mes"
      subtitle={`${payment.name}. Los demás meses no cambian.`}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={CANCEL_CLASS} onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" disabled={saving} className={BUTTON_CLASS}>
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Lo quiero pagar el">
            <input type="date" className={`${INPUT_CLASS} w-full`} value={planned} onChange={(e) => setPlanned(e.target.value)} />
          </Field>
          <Field label="Vence el" hint="Opcional.">
            <input type="date" className={`${INPUT_CLASS} w-full`} value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
        </div>
        <Field label={`Importe esperado (${payment.currency})`}>
          <input className={`${INPUT_CLASS} w-full tabular-nums`} inputMode="decimal" value={expected} onChange={(e) => setExpected(e.target.value)} />
        </Field>
        <Field label="Notas">
          <input className={`${INPUT_CLASS} w-full`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
        </Field>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
    </Modal>
  );
}
