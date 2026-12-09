import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  getSummary,
  getByMonth,
  getByCategory,
  getByBank,
  getTopMerchants,
  getTrends,
} from "../api/stats";
import { listStatements } from "../api/statements";
import { useAuthStore } from "../store/authStore";
import LoadingScreen from "../components/common/LoadingScreen";
import { displayFirstName } from "../store/userName";
import AppHeader from "../components/common/AppHeader";
import { useChartTheme } from "../theme/chartTheme";

const COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f43f5e",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#0ea5e9",
  "#3b82f6",
];

function DashboardPage() {
  const ct = useChartTheme();
  const user = useAuthStore((s) => s.user);
  const [summary, setSummary] = useState(null);
  const [byMonth, setByMonth] = useState([]);
  const [byCategory, setByCategory] = useState([]);
  const [categoryPeriod, setCategoryPeriod] = useState("latest");
  const [byBank, setByBank] = useState([]);
  const [bankPeriod, setBankPeriod] = useState("latest");
  const [topMerchants, setTopMerchants] = useState([]);
  const [merchantPeriod, setMerchantPeriod] = useState("latest");
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  // Pesos and dollars are never summed together: every chart shows one currency
  const [currency, setCurrency] = useState("UYU");
  // Statements waiting for review, e.g. the ones that arrived by email
  const [pendingReview, setPendingReview] = useState([]);

  useEffect(() => {
    listStatements()
      .then((all) => setPendingReview(all.filter((s) => s.status === "pending_review")))
      .catch(() => setPendingReview([]));
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sum, month, trend] = await Promise.all([
          getSummary(currency),
          getByMonth(6, currency),
          getTrends(90, currency),
        ]);
        setSummary(sum);
        setByMonth(month.reverse());
        setTrends(trend);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currency]);

  useEffect(() => {
    const fetchCategoryData = async () => {
      try {
        const cat = await getByCategory(categoryPeriod, currency);
        setByCategory(cat);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCategoryData();
  }, [categoryPeriod, currency]);

  useEffect(() => {
    const fetchBankData = async () => {
      try {
        const bank = await getByBank(bankPeriod, currency);
        setByBank(bank);
      } catch (err) {
        console.error(err);
      }
    };
    fetchBankData();
  }, [bankPeriod, currency]);

  useEffect(() => {
    const fetchMerchantData = async () => {
      try {
        const merch = await getTopMerchants(5, merchantPeriod, currency);
        setTopMerchants(merch);
      } catch (err) {
        console.error(err);
      }
    };
    fetchMerchantData();
  }, [merchantPeriod, currency]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("es-UY", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    }).format(value);
  };

  // Dollar amounts are usually under 1000, so only abbreviate from there
  const formatAxis = (v) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`);

  // Keep "Sin categoría" out of the pie chart (it can dwarf every real
  // category visually) and surface it as a separate callout instead.
  const categorizedData = byCategory.filter((c) => c.category !== "Sin categoría");
  const uncategorized = byCategory.find((c) => c.category === "Sin categoría");
  const totalAllCategories = byCategory.reduce((sum, c) => sum + c.total, 0);
  const uncategorizedPercent =
    uncategorized && totalAllCategories > 0
      ? ((uncategorized.total / totalAllCategories) * 100).toFixed(0)
      : null;

  // "2026-07" -> "jul."
  const formatMonth = (m) => {
    const [y, mo] = String(m).split("-").map(Number);
    if (!y || !mo) return m;
    return new Intl.DateTimeFormat("es-UY", { month: "short" }).format(new Date(y, mo - 1, 1)).replace(".", "");
  };

  // Statements arrive after the month closes, so the calendar month is often
  // empty: the hero shows the latest month that has spending instead.
  const shownMonth = byMonth.length ? byMonth[byMonth.length - 1] : null;
  const shownKey = shownMonth?.month;
  const prevKey = (() => {
    if (!shownKey) return null;
    const [y, mo] = shownKey.split("-").map(Number);
    const d = new Date(y, mo - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();
  const nowKey = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();
  // Spending: going up is bad, going down is good.
  const current = shownMonth?.total || 0;
  const previous = byMonth.find((m) => m.month === prevKey)?.total || 0;
  const change = previous > 0 ? ((current - previous) / previous) * 100 : null;
  const monthName = shownKey
    ? new Intl.DateTimeFormat("es-UY", { month: "long" })
        .format(new Date(Number(shownKey.slice(0, 4)), Number(shownKey.slice(5, 7)) - 1, 1))
        .toLowerCase()
    : new Intl.DateTimeFormat("es-UY", { month: "long" }).format(new Date()).toLowerCase();
  const heroLabel = !shownKey || shownKey === nowKey ? "Gastaste este mes" : `Gastaste en ${monthName}`;
  // Daily spending of the month in the hero, every day present so the line reads as a month
  const monthDays = (() => {
    if (!shownKey) return [];
    const byDate = Object.fromEntries(trends.filter((t) => t.date.startsWith(shownKey)).map((t) => [t.date, t.total]));
    if (Object.keys(byDate).length < 2) return [];
    const [y, mo] = shownKey.split("-").map(Number);
    const last = shownKey === nowKey ? new Date().getDate() : new Date(y, mo, 0).getDate();
    return Array.from({ length: last }, (_, i) => {
      const date = `${shownKey}-${String(i + 1).padStart(2, "0")}`;
      return { date, day: i + 1, total: byDate[date] || 0 };
    });
  })();
  const shortMonth = shownKey ? formatMonth(shownKey).toLowerCase() : "";
  const maxCategory = categorizedData.reduce((m, c) => Math.max(m, c.total), 0);
  const totalBanks = byBank.reduce((sum, b) => sum + b.total, 0);
  const maxBank = byBank.reduce((m, b) => Math.max(m, b.total), 0);
  const firstName = displayFirstName(user);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">
              {firstName ? `Hola, ${firstName}` : "Hola"}
            </h1>
            <p className="mt-1 text-sm text-slate-400 md:text-[15px]">Así vienen tus gastos de {monthName}.</p>
          </div>
          <Segmented
            label="Moneda"
            options={[["UYU", "UYU"], ["USD", "USD"]]}
            value={currency}
            onChange={setCurrency}
          />
        </div>

        {pendingReview.length > 0 && (
          <Link
            to={`/review/${pendingReview[0].id}`}
            className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 hover:border-slate-700 light:shadow-xs md:px-5"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5" />
              </svg>
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-semibold">
                {pendingReview.length === 1
                  ? "Tenés un estado de cuenta para revisar"
                  : `Tenés ${pendingReview.length} estados de cuenta para revisar`}
              </span>
              {pendingReview[0].bank_name && (
                <span className="text-slate-400">
                  {" "}· {pendingReview[0].bank_name}{pendingReview.length > 1 ? " y otros" : ""}
                </span>
              )}
            </span>
            <span className="shrink-0 text-sm font-semibold text-indigo-300">Revisar →</span>
          </Link>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* The one gradient card of the page */}
          <section className="relative flex flex-col overflow-hidden rounded-2xl bg-hero p-6 text-white md:p-7 lg:col-span-2">
            <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/[.07]" aria-hidden="true" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm font-medium text-white/80">{heroLabel}</p>
                <p className="mt-1 text-[40px] font-bold leading-none tracking-tight tabular-nums md:text-[52px]">
                  {formatCurrency(current)}
                </p>
                <p className="mt-3 text-sm text-white/80">
                  {change === null ? (
                    <>Mes anterior: {formatCurrency(previous)}</>
                  ) : (
                    <>
                      <span className="font-semibold text-white">
                        {Math.abs(change).toFixed(1).replace(".", ",")}% {change <= 0 ? "menos" : "más"}
                      </span>{" "}
                      que el mes anterior ({formatCurrency(previous)})
                    </>
                  )}
                </p>
              </div>
              <div className="flex gap-6 text-sm md:gap-8">
                <div>
                  <p className="text-white/70">Transacciones</p>
                  <p className="text-lg font-semibold tabular-nums">{summary?.total_transactions || 0}</p>
                </div>
                <div>
                  <p className="text-white/70">Estados de cuenta</p>
                  <p className="text-lg font-semibold tabular-nums">{summary?.statements_count || 0}</p>
                </div>
              </div>
            </div>
            {monthDays.length > 1 && (
              <>
                <div className="relative -mx-2 mt-5 h-20 lg:mt-auto lg:h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthDays}>
                      <defs>
                        <linearGradient id="dashTrend" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#fff" stopOpacity={0.22} />
                          <stop offset="100%" stopColor="#fff" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="day" hide />
                      <YAxis hide />
                      <Tooltip
                        cursor={{ stroke: "rgba(255,255,255,.4)" }}
                        contentStyle={ct.tooltip}
                        labelFormatter={(day) => `${day} ${shortMonth}`}
                        formatter={(value) => [formatCurrency(value), "Gasto"]}
                      />
                      <Area type="monotone" dataKey="total" stroke="#fff" strokeOpacity={0.85} strokeWidth={1.6} fill="url(#dashTrend)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <p className="relative mt-1 flex justify-between text-xs text-white/70">
                  <span>1 {shortMonth}</span>
                  <span>Gasto por día</span>
                  <span>{monthDays.length} {shortMonth}</span>
                </p>
              </>
            )}
          </section>

          <Card
            title="Por categoría"
            action={<Link to="/categories" className="text-sm font-medium text-indigo-300 hover:text-indigo-200">Editar</Link>}
          >
            <PeriodToggle value={categoryPeriod} onChange={setCategoryPeriod} />
            {categorizedData.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">Todavía no hay gastos categorizados en este período.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {categorizedData.slice(0, 7).map((c, index) => (
                  <li key={c.category}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ct.color(COLORS[index % COLORS.length]) }} />
                        <span className="truncate">{c.category}</span>
                      </span>
                      <span className="font-semibold tabular-nums">{formatCurrency(c.total)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-slate-800">
                      <div
                        className="h-1.5 rounded-full"
                        style={{ width: `${maxCategory ? (c.total / maxCategory) * 100 : 0}%`, background: ct.color(COLORS[index % COLORS.length]) }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {categorizedData.length > 7 && (
              <p className="mt-3 text-xs text-slate-500">Y {categorizedData.length - 7} categorías más.</p>
            )}
            {uncategorized && (
              <p className="mt-4 text-xs text-amber-400">
                {formatCurrency(uncategorized.total)} sin categoría ({uncategorizedPercent}%) ·{" "}
                <Link to="/transactions" className="underline hover:text-amber-300">
                  revisar
                </Link>
              </p>
            )}
          </Card>

          <Card
            title="Últimos 6 meses"
            className="lg:col-span-2"
            action={<Link to="/evolution" className="text-sm font-medium text-indigo-300 hover:text-indigo-200">Ver evolución</Link>}
          >
            <div className="h-56 lg:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byMonth} barCategoryGap="32%">
                  <CartesianGrid vertical={false} stroke={ct.grid} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} stroke={ct.axis} fontSize={12} tickFormatter={formatMonth} />
                  <YAxis axisLine={false} tickLine={false} stroke={ct.axis} fontSize={12} tickFormatter={formatAxis} width={40} />
                  <Tooltip
                    cursor={{ fill: ct.cursor }}
                    contentStyle={ct.tooltip}
                    labelFormatter={formatMonth}
                    formatter={(value) => [formatCurrency(value), "Total"]}
                  />
                  <Bar dataKey="total" radius={[8, 8, 8, 8]}>
                    {byMonth.map((m, i) => (
                      <Cell key={m.month} fill={i === byMonth.length - 1 ? ct.color("#6366f1") : ct.muted} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Dónde más gastás">
            <PeriodToggle value={merchantPeriod} onChange={setMerchantPeriod} />
            {topMerchants.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">Sin gastos en este período.</p>
            ) : (
              <ul className="mt-2">
                {topMerchants.map((m) => (
                  <li key={m.merchant} className="flex items-center gap-3 border-b border-slate-800 py-2.5 last:border-0">
                    <Initial text={m.merchant} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{m.merchant}</span>
                    <span className="text-sm font-semibold tabular-nums">{formatCurrency(m.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Por banco" className="lg:col-span-3">
            <PeriodToggle value={bankPeriod} onChange={setBankPeriod} />
            {byBank.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">Sin gastos en este período.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2">
                {byBank.map((b) => (
                  <div key={b.bank} className="flex items-center gap-3">
                    <Initial text={b.bank} />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="truncate font-medium">{b.bank}</span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(b.total)}
                          {totalBanks > 0 && (
                            <span className="ml-2 text-xs font-normal text-slate-500">
                              {Math.round((b.total / totalBanks) * 100)}%
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-800">
                        <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${maxBank ? (b.total / maxBank) * 100 : 0}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}

function Card({ title, action, className = "", children }) {
  return (
    <section className={`rounded-2xl border border-slate-800 bg-slate-900 p-5 light:shadow-xs md:p-6 ${className}`}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Segmented({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-0.5 self-start rounded-full border border-slate-800 bg-slate-900 p-0.5 text-xs font-medium sm:self-auto">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={`rounded-full px-3 py-1 ${
            value === key ? "bg-slate-800 text-slate-50 light:bg-indigo-500/15 light:text-indigo-300" : "text-slate-400 hover:text-slate-50"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function PeriodToggle({ value, onChange }) {
  return (
    <Segmented
      label="Período"
      options={[["latest", "Último mes"], ["all", "Todo"]]}
      value={value}
      onChange={onChange}
    />
  );
}

function Initial({ text }) {
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-sm font-bold text-slate-400" aria-hidden="true">
      {(text || "?").trim().charAt(0).toUpperCase()}
    </span>
  );
}

export default DashboardPage;
