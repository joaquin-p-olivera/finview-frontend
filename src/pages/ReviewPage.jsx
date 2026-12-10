import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getStatementDetail, confirmStatement, deleteStatement } from "../api/statements";
import { listCategories } from "../api/categories";
import ReviewTable from "../components/review/ReviewTable";
import PdfViewer from "../components/review/PdfViewer";
import ReviewTotals from "../components/review/ReviewTotals";
import { Icon } from "../components/common/PageParts";
import { useConfirm } from "../components/common/Dialogs";

const CHECK = "M5 12.5 10 17 19 7";
const EYE = "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z";

const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const formatDate = (iso) => {
  if (!iso) return "?";
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS_ES[Number(m) - 1]} ${y}`;
};

function ReviewPage() {
  const confirm = useConfirm();
  const { id } = useParams();
  const navigate = useNavigate();
  // the uploaded PDF, passed along by UploadPage (the API doesn't store it)
  const pdfFile = useLocation().state?.file ?? null;
  const [statement, setStatement] = useState(null);
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  // phones: the PDF opens over the list
  const [showPdf, setShowPdf] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [stmt, cats] = await Promise.all([
          getStatementDetail(id),
          listCategories()
        ]);
        setStatement(stmt);
        setRows(
          (stmt.transactions || []).map((tx) => ({
            ...tx
          }))
        );
        setCategories(cats);
      } catch (err) {
        console.error(err);
        setError("No se pudo cargar el parseo para revisión.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleChangeRow = (updatedRow) => {
    setRows((prev) => prev.map((r) => (r.id === updatedRow.id ? updatedRow : r)));
  };

  const handleDeleteRow = (rowId) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const handleConfirm = async () => {
    setSaving(true);
    setError("");
    try {
      const payload = {
        transactions: rows.map((r) => ({
          date: r.date,
          description: r.description,
          merchant: r.merchant,
          amount: r.amount,
          currency: r.currency,
          installment_num: r.installment_num ?? null,
          installment_tot: r.installment_tot ?? null,
          category_id: r.category_id ?? null,
          category_source: r.category_source || "user"
        }))
      };
      await confirmStatement(id, payload);
      navigate("/", { replace: true });
    } catch (err) {
      console.error(err);
      setError("No se pudieron guardar las transacciones. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    const ok = await confirm({
      title: "¿Descartar este estado de cuenta?",
      message: "Vas a tener que subirlo de nuevo.",
      confirmLabel: "Descartar",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteStatement(id);
    } catch (err) {
      console.error(err);
    } finally {
      navigate("/", { replace: true });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        Cargando parseo...
      </div>
    );
  }

  if (!statement) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        No se encontró el estado de cuenta.
      </div>
    );
  }

  const uncategorized = rows.filter((r) => !r.category_id).length;
  const edited = rows.filter((r) => r.category_source === "user").length;
  const tabs = [
    ["all", `Todos · ${rows.length}`],
    ["pending", `Sin categoría · ${uncategorized}`],
    ["edited", `Editados · ${edited}`],
  ];
  const visibleRows = tab === "pending" ? rows.filter((r) => !r.category_id) : tab === "edited" ? rows.filter((r) => r.category_source === "user") : rows;

  const confirmButton = (className = "") => (
    <button
      type="button"
      onClick={handleConfirm}
      disabled={saving || rows.length === 0}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-indigo-500 px-5 whitespace-nowrap py-2.5 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60 ${className}`}
    >
      <Icon d={CHECK} size={16} />
      {saving ? "Guardando..." : "Confirmar y guardar"}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-10">
        <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wide text-indigo-300 uppercase">Paso 2 de 2 · Revisar</p>
            <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">Revisá los movimientos</h1>
            <p className="mt-1 text-sm text-slate-400">
              {statement.bank_name || "Banco"}
              {statement.card_last4 ? ` · tarjeta •••• ${statement.card_last4}` : ""} · {formatDate(statement.period_start)} al{" "}
              {formatDate(statement.period_end)}
            </p>
            <button type="button" onClick={handleCancel} className="mt-2 text-sm font-medium text-slate-400 underline-offset-2 hover:text-slate-50 hover:underline md:hidden">
              Descartar este estado de cuenta
            </button>
          </div>
          <div className="hidden gap-2 md:flex">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-full border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Descartar
            </button>
            {confirmButton()}
          </div>
        </header>

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        <div className="mb-4">
          <ReviewTotals rows={rows} />
        </div>

        {!pdfFile && (
          <div className="mb-4">
            <PdfViewer file={null} />
          </div>
        )}

        <div className={`grid grid-cols-1 gap-5 ${pdfFile ? "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : ""}`}>
          <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 light:shadow-xs">
            <div role="tablist" aria-label="Qué movimientos ver" className="flex gap-1 overflow-x-auto border-b border-slate-800 p-2 text-sm font-medium [scrollbar-width:none]">
              {tabs.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`shrink-0 rounded-full px-3 py-1.5 ${
                    tab === key
                      ? "bg-slate-800 text-slate-50 light:bg-indigo-500/15 light:text-indigo-300"
                      : key === "pending" && uncategorized
                        ? "text-amber-300 hover:text-amber-200"
                        : "text-slate-400 hover:text-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <ReviewTable
              rows={visibleRows}
              allRows={rows}
              categories={categories}
              onChangeRow={handleChangeRow}
              onDeleteRow={handleDeleteRow}
            />
          </section>

          {pdfFile && (
            <div className={`${showPdf ? "fixed inset-0 z-50 flex flex-col bg-slate-950 p-3" : "hidden"} lg:sticky lg:top-6 lg:block lg:h-[calc(100vh-3rem)] lg:p-0`}>
              {showPdf && (
                <button
                  type="button"
                  onClick={() => setShowPdf(false)}
                  className="mb-3 self-end rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 lg:hidden"
                >
                  Volver a los movimientos
                </button>
              )}
              <div className="min-h-0 flex-1 lg:h-full">
                <PdfViewer file={pdfFile} />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* phones: actions always at hand */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur md:hidden">
        {pdfFile && (
          <button
            type="button"
            onClick={() => setShowPdf(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200"
          >
            <Icon d={EYE} size={16} />
            PDF
          </button>
        )}
        {confirmButton("flex-1")}
      </div>
    </div>
  );
}

export default ReviewPage;

