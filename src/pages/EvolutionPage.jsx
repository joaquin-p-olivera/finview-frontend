import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getByBank, getCategoryTrends } from "../api/stats";
import AppHeader from "../components/common/AppHeader";
import LoadingScreen from "../components/common/LoadingScreen";
import { Card, PageTitle, PillSelect, Segmented } from "../components/common/PageParts";
import { useChartTheme } from "../theme/chartTheme";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#0ea5e9", "#3b82f6"];
const UNCATEGORIZED = "Sin categoría";
const UNCATEGORIZED_COLOR = "#64748b";
const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MONTHS_LONG = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];
// How the page shows the data, remembered on this device
const VIEW_KEY = "finview-evolution-view";

const monthLabel = (key) => {
  const [year, month] = key.split("-");
  return `${MONTHS_ES[Number(month) - 1]} ${year.slice(2)}`;
};
const monthLong = (key) => MONTHS_LONG[Number(key.split("-")[1]) - 1];

const formatMoney = (value, currency) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);

// 2500 -> "2,5k" (rounding to whole thousands repeats ticks on small ranges)
const formatAxis = (value) =>
  Math.abs(value) >= 1000 ? `${String(+(value / 1000).toFixed(1)).replace(".", ",")}k` : `${value}`;

const average = (values) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0);

// Change of the last month against the one before; spend going down shows green
function Change({ values, className = "" }) {
  const [before, last] = values.slice(-2);
  if (!before) return null;
  const change = ((last - before) / before) * 100;
  const up = change > 0;
  return (
    <span className={`inline-flex items-center text-xs font-semibold tabular-nums ${up ? "text-red-400" : "text-emerald-400"} ${className}`}>
      {up ? "↑" : "↓"} {Math.abs(change).toLocaleString("es-UY", { maximumFractionDigits: 1 })}%
    </span>
  );
}

function Dot({ color, className = "h-2.5 w-2.5" }) {
  return <span className={`inline-block shrink-0 rounded-full ${className}`} style={{ backgroundColor: color }} />;
}

// View "Una categoría": the picked category's curve, its key numbers and the month by month table
function CurveView({ data, categories, selected, colorOf, currency, onPick }) {
  const ct = useChartTheme();
  const values = selected.totals;
  const avg = average(values);
  const chartData = data.months.map((key, index) => ({ month: monthLabel(key), value: values[index] }));
  const lastKey = data.months[data.months.length - 1];
  const maxIndex = values.indexOf(Math.max(...values));
  const minIndex = values.indexOf(Math.min(...values));
  const color = colorOf[selected.category];
  const maxCell = Math.max(...categories.flatMap((c) => c.totals), 1);

  return (
    <>
      <div role="group" aria-label="Categoría" className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {categories.map((c) => {
          const active = c.category === selected.category;
          return (
            <button
              key={c.category}
              type="button"
              aria-pressed={active}
              onClick={() => onPick(c.category)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
                active ? "border-transparent bg-slate-50 text-slate-950" : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
              }`}
            >
              <Dot color={colorOf[c.category]} className="h-2 w-2" />
              {c.category}
            </button>
          );
        })}
      </div>

      <Card padding="p-5 md:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Dot color={color} />
              {selected.category}
            </p>
            <p className="mt-1 text-[36px] leading-none font-bold tracking-tight tabular-nums md:text-[44px]">
              {formatMoney(values[values.length - 1], currency)}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              en {monthLong(lastKey)} <Change values={values} className="ml-1" />
              {values.length > 1 && values[values.length - 2] ? " vs el mes anterior" : ""}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm md:gap-8">
            <div>
              <p className="text-xs text-slate-400">Promedio</p>
              <p className="font-bold tabular-nums">{formatMoney(avg, currency)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Mes más alto</p>
              <p className="font-bold tabular-nums">{formatMoney(values[maxIndex], currency)}</p>
              <p className="text-xs text-slate-500">{monthLong(data.months[maxIndex])}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Mes más bajo</p>
              <p className="font-bold tabular-nums">{formatMoney(values[minIndex], currency)}</p>
              <p className="text-xs text-slate-500">{monthLong(data.months[minIndex])}</p>
            </div>
          </div>
        </div>
        <div className="mt-6 h-64 md:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="evolutionFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={ct.gridSoft} />
              <XAxis dataKey="month" stroke={ct.axis} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke={ct.axis} fontSize={12} tickFormatter={formatAxis} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={ct.tooltip} itemStyle={{ color: ct.tooltipItem }} formatter={(value) => [formatMoney(value, currency), selected.category]} />
              <ReferenceLine y={avg} stroke={ct.reference} strokeDasharray="4 4" label={{ value: "promedio", position: "insideTopLeft", fill: ct.axis, fontSize: 11 }} />
              <Area type="monotone" dataKey="value" stroke={color} strokeWidth={3} fill="url(#evolutionFill)" dot={{ r: 4, strokeWidth: 2, fill: ct.surface }} activeDot={{ r: 6 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Mes a mes" className="mt-5 overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-400">
              <th className="py-2 pr-4 font-medium">Categoría</th>
              {data.months.map((key) => (
                <th key={key} className="px-1 py-2 text-center font-medium">
                  {monthLabel(key)}
                </th>
              ))}
              <th className="py-2 pl-4 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr
                key={c.category}
                onClick={() => onPick(c.category)}
                className={`cursor-pointer hover:bg-slate-800/40 ${c.category === selected.category ? "font-semibold" : ""}`}
              >
                <td className="py-1 pr-4">
                  <span className="flex items-center gap-2">
                    <Dot color={colorOf[c.category]} className="h-2 w-2" />
                    {c.category}
                  </span>
                </td>
                {c.totals.map((value, index) => (
                  <td key={data.months[index]} className="px-1 py-1">
                    <span
                      className={`block rounded-lg px-2 py-1.5 text-center text-xs tabular-nums ${value ? "" : "text-slate-600"}`}
                      style={value ? { background: `color-mix(in srgb, ${ct.color("#6366f1")} ${Math.round((value / maxCell) * 45)}%, transparent)` } : undefined}
                    >
                      {value ? formatAxis(Math.round(value)) : "—"}
                    </span>
                  </td>
                ))}
                <td className="py-1 pl-4 text-right font-semibold tabular-nums">{formatMoney(c.total, currency)}</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td className="pt-3 pr-4">Total</td>
              {data.totals.map((value, index) => (
                <td key={data.months[index]} className="px-1 pt-3 text-center text-xs tabular-nums">
                  {formatAxis(Math.round(value))}
                </td>
              ))}
              <td className="pt-3 pl-4 text-right tabular-nums">{formatMoney(data.totals.reduce((sum, v) => sum + v, 0), currency)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">Más oscuro, más gasto. Tocá una fila para ver su curva.</p>
      </Card>
    </>
  );
}

// View "Todas": average per month on the highlighted card, then one card per category with a mini chart
function CardsView({ data, categories, colorOf, currency, onPick }) {
  const ct = useChartTheme();
  const lastKey = data.months[data.months.length - 1];
  const totals = data.totals;
  const [before, last] = totals.slice(-2);
  const change = before ? ((last - before) / before) * 100 : null;

  return (
    <>
      <section className="relative mb-5 overflow-hidden rounded-2xl bg-hero p-6 text-white md:p-7">
        <div className="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full bg-white/[.07]" aria-hidden="true" />
        <div className="relative grid grid-cols-1 gap-6 md:grid-cols-[1fr_1.4fr] md:items-end">
          <div>
            <p className="text-sm font-medium text-white/80">Promedio por mes</p>
            <p className="mt-1 text-[40px] leading-none font-bold tracking-tight tabular-nums md:text-[48px]">{formatMoney(average(totals), currency)}</p>
            <p className="mt-3 text-sm text-white/80">
              {monthLong(lastKey).replace(/^./, (c) => c.toUpperCase())} va <span className="font-semibold text-white">{formatMoney(last, currency)}</span>
              {change != null && Number.isFinite(change) && (
                <>
                  , un {Math.abs(change).toLocaleString("es-UY", { maximumFractionDigits: 0 })}% {change > 0 ? "más" : "menos"} que {monthLong(data.months[data.months.length - 2])}
                </>
              )}
              .
            </p>
          </div>
          <div className="h-28">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={totals.map((value, index) => ({ month: MONTHS_ES[Number(data.months[index].split("-")[1]) - 1], value }))} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="month" stroke="rgba(255,255,255,.7)" fontSize={11} tickLine={false} axisLine={false} interval={0} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,.08)" }} contentStyle={ct.tooltip} itemStyle={{ color: ct.tooltipItem }} formatter={(value) => [formatMoney(value, currency), "Total"]} />
                <Bar dataKey="value" radius={[6, 6, 6, 6]} maxBarSize={26}>
                  {totals.map((_, index) => (
                    <Cell key={index} fill={index === totals.length - 1 ? "#ffffff" : "rgba(255,255,255,.28)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => {
          const values = c.totals;
          return (
            <button
              key={c.category}
              type="button"
              onClick={() => onPick(c.category)}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-5 text-left hover:border-slate-700 light:shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                  <Dot color={colorOf[c.category]} />
                  <span className="truncate">{c.category}</span>
                </p>
                <span className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5">
                  <Change values={values} />
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-4">
                <div className="shrink-0">
                  <p className="text-2xl font-bold tabular-nums">{formatMoney(values[values.length - 1], currency)}</p>
                  <p className="text-xs text-slate-500">promedio {formatMoney(average(values), currency)}</p>
                </div>
                <div className="h-14 w-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={values.map((value, index) => ({ index, value }))} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <Bar dataKey="value" radius={[4, 4, 4, 4]} isAnimationActive={false}>
                        {values.map((_, index) => (
                          <Cell key={index} fill={index === values.length - 1 ? colorOf[c.category] : ct.muted} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-slate-500">Tocá una categoría para ver su curva.</p>
    </>
  );
}

function EvolutionPage() {
  // Pesos and dollars are never summed together, like the dashboard
  const [currency, setCurrency] = useState("UYU");
  const [months, setMonths] = useState(6);
  const [bank, setBank] = useState("");
  const [banks, setBanks] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // one category at a time on the curve, picked by clicking it
  const [picked, setPicked] = useState("");
  const [view, setView] = useState(() => (localStorage.getItem(VIEW_KEY) === "cards" ? "cards" : "curve"));

  const changeView = (value) => {
    setView(value);
    localStorage.setItem(VIEW_KEY, value);
  };

  useEffect(() => {
    getByBank("all")
      .then((list) => setBanks(list.map((b) => b.bank)))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError("");
    getCategoryTrends(months, currency, bank)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setError("No se pudo cargar la evolución.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [months, currency, bank]);

  const categories = data?.categories ?? [];
  const ct = useChartTheme();

  // each category keeps its color in the charts, the chips and the table
  const colorOf = useMemo(() => {
    const colors = {};
    categories
      .filter((c) => c.category !== UNCATEGORIZED)
      .forEach((c, index) => {
        colors[c.category] = ct.color(COLORS[index % COLORS.length]);
      });
    colors[UNCATEGORIZED] = UNCATEGORIZED_COLOR;
    return colors;
  }, [categories, ct.theme]);

  if (loading) {
    return <LoadingScreen />;
  }

  // the picked category, or the biggest one when it isn't in the current data
  const selected = categories.find((c) => c.category === picked) ?? categories[0];
  const hasData = categories.length > 0;

  const pickCategory = (category) => {
    setPicked(category);
    changeView("curve");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader showUpload />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <PageTitle title="Evolución" subtitle={`Cuánto gastaste en cada categoría, mes a mes${bank ? ` con ${bank}` : ""}.`}>
          {banks.length > 1 && (
            <PillSelect label="Banco" value={bank} onChange={setBank} active={!!bank}>
              <option value="">Todos los bancos</option>
              {banks.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </PillSelect>
          )}
          <Segmented label="Período" options={[[3, "3 meses"], [6, "6 meses"], [12, "12 meses"]]} value={months} onChange={setMonths} />
          <Segmented label="Moneda" options={[["UYU", "UYU"], ["USD", "USD"]]} value={currency} onChange={setCurrency} />
        </PageTitle>

        <div className="mb-5">
          <Segmented label="Vista" options={[["curve", "Una categoría"], ["cards", "Todas las categorías"]]} value={view} onChange={changeView} />
        </div>

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        {!hasData && !error && (
          <Card className="text-center">
            <p className="text-sm text-slate-400">
              No hay gastos en {currency}
              {bank ? ` con ${bank}` : ""} para mostrar.{" "}
              <Link to="/upload" className="font-medium text-indigo-300 hover:text-indigo-200">
                Subí un estado de cuenta
              </Link>{" "}
              o probá con otra moneda.
            </p>
          </Card>
        )}

        {hasData &&
          (view === "cards" ? (
            <CardsView data={data} categories={categories} colorOf={colorOf} currency={currency} onPick={pickCategory} />
          ) : (
            <CurveView data={data} categories={categories} selected={selected} colorOf={colorOf} currency={currency} onPick={setPicked} />
          ))}
      </main>
    </div>
  );
}

export default EvolutionPage;
