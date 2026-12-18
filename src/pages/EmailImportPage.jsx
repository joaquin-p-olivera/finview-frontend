import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../components/common/AppHeader";
import LoadingScreen from "../components/common/LoadingScreen";
import BankPasswords from "../components/emailImport/BankPasswords";
import NotificationsNotice from "../components/emailImport/NotificationsNotice";
import { useConfirm } from "../components/common/Dialogs";
import { Card, Icon, PageTitle } from "../components/common/PageParts";
import { getEmailImport, regenerateEmailImportAddress } from "../api/emailImport";
import { getErrorMessage } from "../api/client";

const MAIL_ICON = "M4 6h16v12H4zM4 7l8 6 8-6";
const COPY_ICON = "M8 8h12v12H8zM4 16V4h12";
const CHECK_ICON = "M5 12.5 10 17 19 7";
const REFRESH_ICON = "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7";

const formatDateTime = (value) =>
  new Date(value).toLocaleString("es-UY", { dateStyle: "short", timeStyle: "short" });

const formatPeriod = (start, end) => {
  if (!start || !end) return null;
  const fmt = (d) => new Date(`${d}T00:00:00`).toLocaleDateString("es-UY", { day: "numeric", month: "short" });
  return `${fmt(start)} – ${fmt(end)}`;
};

const PILL = {
  error: ["Error", "bg-red-500/15 text-red-300"],
  duplicate: ["Ya estaba", "bg-slate-800 text-slate-300"],
  processing: ["Procesando", "bg-amber-500/15 text-amber-300"],
  confirmed: ["Confirmado", "bg-emerald-500/15 text-emerald-300"],
  pending_review: ["Para revisar", "bg-indigo-500/15 text-indigo-300"],
  imported: ["Importado", "bg-slate-800 text-slate-300"],
};

const pillKey = (item) => {
  if (["error", "duplicate", "processing"].includes(item.status)) return item.status;
  if (item.statement_status === "confirmed" || item.statement_status === "pending_review") {
    return item.statement_status;
  }
  return "imported";
};

// The most likely fix for a mail that failed is a missing or wrong PDF password.
const isPasswordError = (message) => /contrase/i.test(message || "");

const STEPS = [
  ["Reenviá el mail del banco", "a tu dirección. Lo revisamos cada 10 minutos, así que puede tardar un poco en aparecer."],
  [
    "O automatizalo en Gmail",
    "En Configuración → Reenvío y correo POP/IMAP agregá tu dirección; el código de confirmación te aparece acá. Después creá un filtro con el remitente del banco y elegí “Reenviar a”.",
  ],
  ["Revisalo y confirmalo", "como cualquier estado de cuenta que subís."],
];

function ImportRow({ item }) {
  const [label, tone] = PILL[pillKey(item)];
  const period = formatPeriod(item.period_start, item.period_end);
  const failed = item.status === "error";
  return (
    <li className="flex items-center gap-3 border-b border-slate-800 py-3 last:border-0">
      <span
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          failed ? "bg-red-500/10 text-red-300" : "bg-slate-800 text-slate-400"
        }`}
      >
        <Icon d={MAIL_ICON} size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="truncate text-sm font-semibold">
            {item.bank_name || item.filename || item.subject || "Mail sin asunto"}
          </span>
          {period && <span className="text-xs text-slate-400">{period}</span>}
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${tone}`}>{label}</span>
        </div>
        <p className="truncate text-xs text-slate-500">
          {formatDateTime(item.created_at)}
          {item.sender ? ` · ${item.sender}` : ""}
        </p>
        {failed && item.error_message && (
          <p className="mt-1 text-xs text-red-300">
            {item.error_message}{" "}
            {isPasswordError(item.error_message) && (
              <a href="#contrasenas" className="font-medium whitespace-nowrap text-indigo-300 hover:text-indigo-200">
                Guardar contraseña →
              </a>
            )}
          </p>
        )}
      </div>
      {item.status === "done" && item.statement_status === "pending_review" && (
        <Link
          to={`/review/${item.statement_id}`}
          className="inline-flex shrink-0 items-center rounded-full bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400"
        >
          Revisar
        </Link>
      )}
    </li>
  );
}

function EmailImportPage() {
  const confirm = useConfirm();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await getEmailImport());
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo cargar la importación por mail."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(data.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const regenerate = async () => {
    const ok = await confirm({
      title: "¿Cambiar la dirección?",
      message:
        "Vas a tener una dirección nueva y la actual deja de funcionar. Si tenés un filtro de Gmail, vas a tener que cambiarlo.",
      confirmLabel: "Cambiar dirección",
      danger: true,
    });
    if (!ok) return;
    setRegenerating(true);
    try {
      setData(await regenerateEmailImportAddress());
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo cambiar la dirección."));
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <PageTitle
          title="Importar por mail"
          subtitle="Reenviá el mail del banco y el estado de cuenta te espera listo para revisar. El PDF no se guarda y el mail se borra apenas se procesa."
        />

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        {data && !data.enabled && (
          <Card>
            <p className="text-sm text-slate-300">
              La importación por mail todavía no está disponible. Mientras tanto podés{" "}
              <Link to="/upload" className="font-medium text-indigo-400 hover:text-indigo-300">
                subir el PDF
              </Link>
              .
            </p>
          </Card>
        )}

        {data?.enabled && (
          <>
            <section className="relative mb-5 overflow-hidden rounded-2xl bg-hero p-6 text-white md:p-7">
              <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10" aria-hidden="true" />
              <p className="relative text-sm text-white/80">Tu dirección de Finview</p>
              <div className="relative mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                <p className="min-w-0 flex-1 font-mono text-lg font-semibold break-all sm:truncate md:text-2xl" title={data.address}>
                  {data.address}
                </p>
                <button
                  type="button"
                  onClick={copyAddress}
                  className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#4338ca] hover:bg-white/90 sm:self-auto"
                >
                  <Icon d={copied ? CHECK_ICON : COPY_ICON} size={16} />
                  {copied ? "¡Copiada!" : "Copiar"}
                </button>
              </div>
              <p className="relative mt-3 text-xs text-white/75">
                Cualquiera que la tenga puede mandarte estados de cuenta para revisar. Si se filtró,{" "}
                <button
                  type="button"
                  onClick={regenerate}
                  disabled={regenerating}
                  className="font-medium text-white underline underline-offset-2 hover:text-white/90 disabled:opacity-60"
                >
                  {regenerating ? "cambiando..." : "cambiala"}
                </button>
                .
              </p>
            </section>

            {data.gmail_confirmation && (
              <section className="mb-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm md:p-6">
                <p className="font-semibold text-amber-200">Gmail pidió confirmar el reenvío</p>
                <p className="mt-1 text-slate-300">
                  Ingresá este código en Gmail (Configuración → Reenvío y correo POP/IMAP) o abrí el
                  link de confirmación. Llegó el {formatDateTime(data.gmail_confirmation.received_at)}.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {data.gmail_confirmation.code && (
                    <code className="rounded-xl bg-slate-950 px-3 py-2 text-lg tracking-widest text-slate-50">
                      {data.gmail_confirmation.code}
                    </code>
                  )}
                  {data.gmail_confirmation.link && (
                    <a
                      href={data.gmail_confirmation.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-amber-400/60 px-4 py-2 text-amber-200 hover:bg-amber-500/10"
                    >
                      Abrir link de confirmación
                    </a>
                  )}
                </div>
              </section>
            )}

            <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
              <Card
                className="min-w-0 self-start"
                title="Últimos mails"
                action={
                  <button
                    type="button"
                    onClick={refresh}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-50 disabled:opacity-60"
                  >
                    <Icon d={REFRESH_ICON} size={14} className={refreshing ? "animate-spin" : ""} />
                    Actualizar
                  </button>
                }
              >
                {data.imports.length === 0 ? (
                  <div className="py-8 text-center">
                    <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
                      <Icon d={MAIL_ICON} size={20} />
                    </span>
                    <p className="mt-3 text-sm font-semibold">Todavía no llegó ningún estado de cuenta</p>
                    <p className="mt-1 text-xs text-slate-500">Cuando reenvíes uno, va a aparecer acá.</p>
                  </div>
                ) : (
                  <ul>
                    {data.imports.map((item) => (
                      <ImportRow key={item.id} item={item} />
                    ))}
                  </ul>
                )}
              </Card>

              <div className="min-w-0 space-y-4">
                <Card title="Cómo usarla">
                  <ol className="space-y-3">
                    {STEPS.map(([title, text], i) => (
                      <li key={title} className="flex gap-3">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-xs font-bold text-indigo-300">
                          {i + 1}
                        </span>
                        <p className="text-sm">
                          <span className="font-semibold">{title}</span> <span className="text-slate-400">{text}</span>
                        </p>
                      </li>
                    ))}
                  </ol>
                </Card>
                <BankPasswords />
                <NotificationsNotice enabled={data.notifications !== false} onChange={setData} />
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-slate-500">
              ¿Preferís subirlo a mano?{" "}
              <Link to="/upload" className="font-medium text-indigo-400 hover:text-indigo-300">
                Subir el PDF
              </Link>
            </p>
          </>
        )}
      </main>
    </div>
  );
}

export default EmailImportPage;
