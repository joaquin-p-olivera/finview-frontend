import { getErrorMessage } from "../../api/client";

export const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const WEEKDAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

// Whole numbers without decimals, anything else with two
export const formatMoney = (value, currency = "UYU", round = false) => {
  const v = Number(value || 0);
  const frac = !round && Math.round(v * 100) % 100 !== 0 ? 2 : 0;
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency,
    minimumFractionDigits: frac,
    maximumFractionDigits: frac,
  }).format(round ? Math.round(v) : v);
};

// "2027-01" <-> { year, month }
export const periodLabel = (period) => {
  const [y, m] = period.split("-").map(Number);
  const name = MONTHS[m - 1];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${y}`;
};
export const shiftPeriod = (period, n) => {
  const [y, m] = period.split("-").map(Number);
  const idx = y * 12 + m - 1 + n;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
};

// "2027-01-05" parts, without time zone surprises
export const dateParts = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  return { day: d, month: MONTHS_SHORT[m - 1], weekday: WEEKDAYS[wd] };
};
export const shortDate = (iso) => {
  if (!iso) return "";
  const p = dateParts(iso);
  return `${p.day} ${p.month}`;
};
export const longDate = (iso) => {
  if (!iso) return "";
  const p = dateParts(iso);
  return `${p.weekday} ${p.day} ${p.month}`;
};
export const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
export const daysUntil = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  const [ty, tm, td] = todayIso().split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
};

// "Todos los meses · cuota 16 de 60"
export const scheduleLabel = (fe) => {
  let text;
  if (fe.schedule === "every_n_months") {
    text = fe.interval_months === 12 ? "Una vez al año" : `Cada ${fe.interval_months} meses`;
  } else if (fe.schedule === "months") {
    text = (fe.months || []).map((m) => MONTHS_SHORT[m - 1]).join(", ");
    text = text.charAt(0).toUpperCase() + text.slice(1);
  } else if (fe.schedule === "once") {
    text = `Solo ${periodLabel(fe.start_period).toLowerCase()}`;
  } else {
    text = "Todos los meses";
  }
  if (fe.installments_total) text += ` · ${fe.installments_total} cuotas`;
  return text;
};

export const daysLabel = (fe) => {
  const day = (d) => (d === 31 ? "el último día" : `el ${d}`);
  let text = `Pagar ${day(fe.pay_day)}${fe.pay_month_before ? " del mes anterior" : ""}`;
  if (fe.due_day) text += ` · vence ${day(fe.due_day)}`;
  return text;
};

// FastAPI validation errors come as a list
export const apiError = (err, fallback) => {
  const detail = err?.response?.data?.detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg.replace(/^Value error, /, "");
  return getErrorMessage(err, fallback);
};

// Parse "20.600", "1.764,36" or "1764.36" typed by the user
export const parseAmount = (text) => {
  const s = String(text ?? "").trim().replace(/\s|\$/g, "");
  if (!s) return null;
  let normalized;
  if (s.includes(",")) normalized = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) normalized = s.replace(/\./g, "");
  else normalized = s;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
};

// Amount for an input: "20600" or "10793,40"
export const amountInput = (value) => {
  if (value === null || value === undefined) return "";
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",");
};
