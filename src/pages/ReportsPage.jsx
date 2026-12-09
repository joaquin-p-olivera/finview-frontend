import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { listStatements } from "../api/statements";
import { getStatementReport } from "../api/stats";
import AppHeader from "../components/common/AppHeader";
import LoadingScreen from "../components/common/LoadingScreen";
import { Card, Icon, ICONS, PageTitle, Segmented } from "../components/common/PageParts";
import { useChartTheme } from "../theme/chartTheme";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#0ea5e9", "#3b82f6"];
const UNCATEGORIZED = "Sin categoría";
const UNCATEGORIZED_COLOR = "#f59e0b";
const OTHER_CHARGES = "Otros cargos";
const CURRENCY_LABELS = { UYU: "Pesos (UYU)", USD: "Dólares (USD)" };

const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const formatDate = (iso) => {
  if (!iso) return "?";
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS_ES[Number(m) - 1]} ${y}`;
};

const formatMoney = (value, currency) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

const statementLabel = (s) => `${s.bank_name || "Banco"} · ${formatDate(s.period_start)} al ${formatDate(s.period_end)}`;

const totalOf = (section) => (section ? section.statement_total ?? section.categorized_total : null);

// Change against the previous statement of the same bank, in the same currency
function Change({ current, previous }) {
  if (!previous) return null;
  const change = ((current - previous) / previous) * 100;
  if (!Number.isFinite(change)) return null;
  const up = change > 0;
  return (
    <p className={`mt-1 text-xs font-semibold tabular-nums ${up ? "text-red-400" : "text-emerald-400"}`}>
      {up ? "↑" : "↓"} {Math.abs(change).toLocaleString("es-UY", { maximumFractionDigits: 1 })}%
      <span className="font-normal text-slate-500"> vs el anterior</span>
    </p>
  );
}

function CurrencyReport({ data, previousTotal }) {
  const ct = useChartTheme();
  const { currency, categories, other_charges, statement_total } = data;
  const total = totalOf(data);

  // One color per category (uncategorized in amber, bank charges in gray), shared by the donut and the table
  const rows = useMemo(() => {
    let index = 0;
    const list = categories.map((c) => ({
      name: c.category,
      total: c.total,
      color: c.category === UNCATEGORIZED ? UNCATEGORIZED_COLOR : ct.color(COLORS[index++ % COLORS.length]),
    }));
    if (other_charges) list.push({ name: OTHER_CHARGES, total: other_charges, color: ct.reference });
    return list;
  }, [categories, other_charges, ct]);

  // The donut only has room for positive amounts; refunds still count in the table
  const pieData = rows.filter((r) => r.total > 0);
  const percent = (value) => (total ? ((value / total) * 100).toLocaleString("es-UY", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "0,0");

  return (
    <>
      <Card padding="p-5 md:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[18rem_1fr]">
          <div className="relative mx-auto h-64 w-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="total" nameKey="name" innerRadius="72%" outerRadius="100%" paddingAngle={1.5} stroke="none" startAngle={90} endAngle={-270}>
                  {pieData.map((r) => (
                    <Cell key={r.name} fill={r.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={ct.tooltip} itemStyle={{ color: ct.tooltipItem }} formatter={(value, name) => [formatMoney(value, currency), name]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-xs text-slate-400">{statement_total != null ? "Total del estado" : "Total categorizado"}</p>
              <p className="text-2xl font-bold tabular-nums">{formatMoney(total, currency)}</p>
              <Change current={total} previous={previousTotal} />
            </div>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left text-xs text-slate-400">
                <th className="pb-2 font-medium">Categoría</th>
                <th className="pb-2 text-right font-medium">Monto</th>
                <th className="hidden pb-2 pl-4 text-right font-medium sm:table-cell">%</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-b border-slate-800 last:border-0">
                  <td className="py-2.5">
                    <span className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: r.color }} />
                      {r.name === OTHER_CHARGES ? "Otros cargos (seguro, intereses, comisiones)" : r.name}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{formatMoney(r.total, currency)}</td>
                  <td className="hidden py-2.5 pl-4 text-right tabular-nums text-slate-400 sm:table-cell">{percent(r.total)}%</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className="pt-3">Total</td>
                <td className="pt-3 text-right tabular-nums">{formatMoney(total, currency)}</td>
                <td className="hidden sm:table-cell" />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <p className="mt-4 text-xs text-slate-500">
        {statement_total != null
          ? "\"Otros cargos\" es la diferencia entre el total oficial del banco y la suma de tus compras: seguros, intereses y comisiones."
          : "Este estado de cuenta no tiene el total oficial del banco, así que no se pueden calcular los otros cargos (seguro, intereses, comisiones)."}
      </p>
    </>
  );
}

function ReportsPage() {
  const [statements, setStatements] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [report, setReport] = useState(null);
  const [previousReport, setPreviousReport] = useState(null);
  const [currency, setCurrency] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const all = await listStatements();
        const confirmed = all
          .filter((s) => s.status === "confirmed")
          .sort((a, b) => (b.period_end || "").localeCompare(a.period_end || ""));
        setStatements(confirmed);
        if (confirmed.length) setSelectedId(confirmed[0].id);
      } catch (err) {
        console.error(err);
        setError("No se pudieron cargar los estados de cuenta.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    const load = async () => {
      setLoadingReport(true);
      setError(null);
      setPreviousReport(null);
      try {
        const result = await getStatementReport(selectedId);
        if (cancelled) return;
        setReport(result);
        setCurrency((prev) => (result.currencies.some((c) => c.currency === prev) ? prev : result.currencies[0]?.currency || ""));
      } catch (err) {
        console.error(err);
        if (!cancelled) setError("No se pudo cargar el reporte.");
      } finally {
        if (!cancelled) setLoadingReport(false);
      }
      // The previous statement of the same bank, for the change shown in the donut
      const current = statements.find((s) => s.id === selectedId);
      const previous = statements.find(
        (s) => s.id !== selectedId && s.bank_name === current?.bank_name && (s.period_end || "") < (current?.period_end || "")
      );
      if (previous) {
        getStatementReport(previous.id)
          .then((result) => !cancelled && setPreviousReport(result))
          .catch((err) => console.error(err));
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedId, statements]);

  if (loading) {
    return <LoadingScreen />;
  }

  const section = report?.currencies.find((c) => c.currency === currency);
  const previousSection = previousReport?.currencies.find((c) => c.currency === currency);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader showUpload />

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <PageTitle title="Reportes" subtitle="Elegí un estado de cuenta para ver en qué se fue.">
          {statements.length > 0 && (
            <span className="relative inline-flex max-w-full items-center">
              <Icon d={ICONS.file} size={16} className="pointer-events-none absolute left-4 text-indigo-300" />
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Estado de cuenta"
                className="max-w-full appearance-none truncate rounded-full border border-slate-800 bg-slate-900 py-2 pr-10 pl-10 text-sm font-medium text-slate-50 light:shadow-xs focus:border-indigo-500 focus:outline-hidden"
              >
                {statements.map((s) => (
                  <option key={s.id} value={s.id}>
                    {statementLabel(s)}
                  </option>
                ))}
              </select>
              <Icon d={ICONS.chevron} size={14} className="pointer-events-none absolute right-4 opacity-60" />
            </span>
          )}
        </PageTitle>

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        {statements.length === 0 && !error && (
          <Card>
            <p className="text-sm text-slate-400">
              Todavía no hay estados de cuenta confirmados.{" "}
              <Link to="/upload" className="font-medium text-indigo-300 hover:text-indigo-200">
                Subir uno
              </Link>
            </p>
          </Card>
        )}

        {report && (
          <div className={loadingReport ? "opacity-60" : ""}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              {report.currencies.length > 1 ? (
                <Segmented
                  label="Moneda"
                  options={report.currencies.map((c) => [c.currency, CURRENCY_LABELS[c.currency] || c.currency])}
                  value={currency}
                  onChange={setCurrency}
                />
              ) : (
                <span className="text-sm font-medium text-slate-300">{CURRENCY_LABELS[currency] || currency}</span>
              )}
              <span className="text-sm text-slate-400">
                <span className="text-slate-200">{report.statement.bank_name}</span>
                {report.statement.card_last4 && ` · tarjeta •••• ${report.statement.card_last4}`}
              </span>
            </div>
            {section ? (
              <CurrencyReport data={section} previousTotal={totalOf(previousSection)} />
            ) : (
              <Card>
                <p className="text-sm text-slate-400">Este estado de cuenta no tiene transacciones.</p>
              </Card>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default ReportsPage;
