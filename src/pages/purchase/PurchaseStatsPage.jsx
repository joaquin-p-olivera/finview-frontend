import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { getPurchaseStats } from "../../api/purchase";
import { useChartTheme } from "../../theme/chartTheme";
import AppHeader from "../../components/common/AppHeader";
import { Card, Initial, PageTitle, ProgressBar, PURCHASE_LINKS, Segmented } from "../../components/common/PageParts";

const PERIODS = [
  [7, "7 días"],
  [30, "30 días"],
  [90, "90 días"],
  [365, "1 año"],
];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];

const formatCurrency = (value) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 }).format(value);

const monthLabel = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]}${m === 1 ? ` ${String(y).slice(2)}` : ""}`;
};

const dayLabel = (date) =>
  date ? new Date(`${date}T12:00:00`).toLocaleDateString("es-UY", { day: "numeric", month: "short" }) : "";

function HeroStat({ label, value }) {
  return (
    <div className="rounded-xl bg-white/10 p-3">
      <p className="text-xs text-white/70 sm:text-sm">{label}</p>
      <p className="truncate text-base font-bold tabular-nums sm:text-lg">{value}</p>
    </div>
  );
}

function PurchaseStatsPage() {
  const ct = useChartTheme();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError(null);
      try {
        setStats(await getPurchaseStats(days));
      } catch (err) {
        console.error(err);
        setStats(null);
        setError("No se pudieron cargar los totales. Probá de nuevo más tarde.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [days]);

  const periodName = days === 365 ? "el último año" : `los últimos ${days} días`;
  const carts = [...(stats?.individual_carts || [])].reverse();
  const maxCart = Math.max(0, ...carts.map((c) => c.total));
  const byStore = [...(stats?.by_store || [])].sort((a, b) => b.total - a.total);
  const maxStore = byStore[0]?.total || 0;
  const months = (stats?.by_month || []).map((m) => ({ ...m, label: monthLabel(m.month) }));
  const previous = stats?.previous_total;
  const change = previous ? ((stats.total_spent - previous) / previous) * 100 : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader links={PURCHASE_LINKS} />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <Link to="/purchase" className="mb-2 inline-block text-sm font-medium text-slate-400 hover:text-slate-50">← Compras</Link>
        <PageTitle title="Totales del súper" subtitle="Cuánto gastás por mes, por supermercado y por carrito.">
          <Segmented label="Período" options={PERIODS} value={days} onChange={setDays} />
        </PageTitle>

        {loading && !stats ? (
          <p className="py-10 text-center text-slate-400">Cargando…</p>
        ) : error ? (
          <Card className="border-red-500/40 text-center text-sm text-red-400">{error}</Card>
        ) : (
          <div className={`grid gap-4 lg:grid-cols-3 ${loading ? "opacity-60" : ""}`}>
            <div className="relative overflow-hidden rounded-2xl bg-hero p-5 text-white md:p-6 lg:col-span-2">
              <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10" aria-hidden="true" />
              <p className="relative text-sm text-white/80">Gastaste en el súper · {periodName}</p>
              <p className="relative mt-1 text-[36px] font-bold tracking-tight tabular-nums md:text-[40px]">
                {formatCurrency(stats.total_spent)}
              </p>
              {change != null && (
                <p className="relative text-sm text-white/80">
                  {change <= 0 ? "↓" : "↑"} {Math.abs(change).toFixed(0)}% que {days === 365 ? "el año" : `los ${days} días`} anteriores
                </p>
              )}
              <div className="relative mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                <HeroStat label="Carritos" value={stats.carts_count} />
                <HeroStat label="Promedio" value={formatCurrency(stats.avg_per_cart)} />
                <HeroStat label="Más caro" value={formatCurrency(maxCart)} />
              </div>
            </div>

            <Card title="Por mes">
              {months.length > 0 ? (
                <ResponsiveContainer width="100%" height={170}>
                  <BarChart data={months} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="label" stroke={ct.axis} fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: ct.grid }}
                      contentStyle={ct.tooltip}
                      formatter={(value) => [formatCurrency(value), "Gastado"]}
                    />
                    <Bar dataKey="total" radius={[6, 6, 6, 6]}>
                      {months.map((m, i) => (
                        <Cell key={m.month} fill={i === months.length - 1 ? "var(--color-indigo-500)" : ct.muted} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="py-10 text-center text-sm text-slate-400">Sin carritos en {periodName}.</p>
              )}
            </Card>

            <Card title="Por supermercado">
              {byStore.length > 0 ? (
                <ul className="space-y-3">
                  {byStore.map((s) => (
                    <li key={s.store}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-semibold">{s.store}</span>
                        <span className="tabular-nums">{formatCurrency(s.total)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ProgressBar pct={(s.total / maxStore) * 100} color="var(--color-slate-500)" className="mt-1.5 flex-1" />
                        <span className="mt-1 shrink-0 text-xs text-slate-500">
                          {s.count} {s.count === 1 ? "carrito" : "carritos"}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-6 text-center text-sm text-slate-400">Sin carritos en {periodName}.</p>
              )}
            </Card>

            <Card
              title="Carritos"
              className="lg:col-span-2"
              action={
                <Link to="/purchase/analysis" className="text-sm font-medium text-indigo-300 hover:text-indigo-200">
                  Análisis por producto →
                </Link>
              }
            >
              {carts.length > 0 ? (
                <ul>
                  {carts.map((c) => (
                    <li key={c.id} className="border-b border-slate-800 last:border-0">
                      <Link to={`/purchase/cart/${c.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-slate-800/50">
                        <Initial text={c.store} className="h-9 w-9" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{c.store}</p>
                          <p className="text-xs text-slate-500">{dayLabel(c.date)}</p>
                        </div>
                        <div className="hidden w-40 sm:block">
                          <ProgressBar pct={maxCart ? (c.total / maxCart) * 100 : 0} color="var(--color-slate-500)" className="" />
                        </div>
                        <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatCurrency(c.total)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-6 text-center text-sm text-slate-400">Sin carritos terminados en {periodName}.</p>
              )}
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

export default PurchaseStatsPage;
