import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { uploadStatement, getStatementStatus } from "../api/statements";
import { getErrorMessage } from "../api/client";
import AppHeader from "../components/common/AppHeader";

function UploadPage() {
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (f && f.type !== "application/pdf") {
      setError("Solo se permiten archivos PDF.");
      setFile(null);
      return;
    }
    setError("");
    setFile(f || null);
  };

  const pollStatus = async (id) => {
    let attempts = 0;
    const maxAttempts = 150; // 5 minutos aprox si llamamos cada 2s (un PDF largo puede tardar)

    const interval = setInterval(async () => {
      attempts += 1;
      try {
        const status = await getStatementStatus(id);
        if (status.status === "pending_review") {
          clearInterval(interval);
          setIsUploading(false);
          navigate(`/review/${id}`, { replace: true, state: { file } });
        } else if (status.status === "error") {
          clearInterval(interval);
          setIsUploading(false);
          setError(status.error_message || "Hubo un error al procesar el PDF.");
        } else if (attempts >= maxAttempts) {
          clearInterval(interval);
          setIsUploading(false);
          setError("El parseo está tardando demasiado. Probá nuevamente más tarde.");
        }
      } catch (err) {
        console.error(err);
        clearInterval(interval);
        setIsUploading(false);
        setError("No se pudo consultar el estado del parseo.");
      }
    }, 2000);
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Seleccioná un PDF para continuar.");
      return;
    }
    setIsUploading(true);
    setError("");
    try {
      const stmt = await uploadStatement(file, password);
      await pollStatus(stmt.id);
    } catch (err) {
      console.error(err);
      setIsUploading(false);
      setError(getErrorMessage(err, "No se pudo subir el archivo. Verificá el tamaño y el formato."));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader />
      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">Subir estado de cuenta</h1>
          <p className="mt-1 text-sm text-slate-400 md:text-[15px]">
            Subí el PDF de tu banco y Finview lo lee con IA. El PDF no se guarda: se usa solo para leer las transacciones.
          </p>
        </div>
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 light:shadow-xs md:p-6">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChange({ target: { files: e.dataTransfer.files } });
            }}
            className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950 px-6 py-10 text-center hover:border-indigo-500/60 focus-within:border-indigo-500"
          >
            <input type="file" accept="application/pdf" onChange={handleFileChange} className="sr-only" />
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-hero text-white" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
              </svg>
            </span>
            <span className="mt-4 font-semibold">{file ? "Cambiar el PDF" : "Arrastrá el PDF acá"}</span>
            <span className="mt-1 text-sm text-slate-400">o tocá para elegirlo · solo PDF</span>
          </label>
          {file && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-800 px-3 py-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-[10px] font-bold text-red-400">PDF</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-slate-500">{Math.max(1, Math.round(file.size / 1024))} KB</p>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-emerald-400" aria-hidden="true">
                <path d="M5 12l5 5L20 7" />
              </svg>
            </div>
          )}
          <label className="mt-4 block text-sm">
            <span className="mb-1.5 block font-medium">Contraseña del PDF (solo si tiene)</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
              placeholder="Ej. tu cédula, para Santander"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden"
            />
          </label>
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
          <button
            type="button"
            onClick={handleUpload}
            disabled={isUploading || !file}
            className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-full bg-indigo-500 px-5 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60 sm:w-auto"
          >
            {isUploading ? "Leyendo el estado de cuenta..." : "Leer estado de cuenta"}
          </button>
        </section>
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 light:shadow-xs sm:flex-row sm:items-center sm:gap-5 md:p-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
          </div>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-slate-50">¿Te llega por mail? Reenvialo a Finview</h2>
            <p className="mt-1 text-sm text-slate-400">
              Reenviá el mail del banco a tu dirección de Finview y el estado de cuenta aparece listo
              para revisar, sin bajar el PDF. Con un filtro de Gmail pasa solo todos los meses.
            </p>
          </div>
          <Link
            to="/email-import"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-slate-700 px-4 text-sm font-semibold text-slate-50 hover:bg-slate-800"
          >
            Importar por mail
          </Link>
        </section>
      </main>
    </div>
  );
}

export default UploadPage;

