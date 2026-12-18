import { useCallback, useEffect, useState } from "react";
import { deleteBankPassword, getBankPasswords, saveBankPassword } from "../../api/emailImport";
import { getErrorMessage } from "../../api/client";
import { useConfirm } from "../common/Dialogs";
import { BUTTON_CLASS, Card, ICONS, Icon, IconButton, INPUT_CLASS } from "../common/PageParts";

const KEY_ICON = "M15 7a4 4 0 1 1-3.9 5H8v3H5v-3H3V9h8.1A4 4 0 0 1 15 7Z";

// Eye icons (outline, 24x24) for the show/hide password button.
function EyeIcon({ crossed }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {crossed && <path d="M4 4l16 16" />}
    </svg>
  );
}

// Saved PDF passwords per bank, so the email import can open protected
// statements (Santander uses the holder's ID number).
function BankPasswords() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [bankName, setBankName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setItems(await getBankPasswords());
    } catch (err) {
      setError(getErrorMessage(err, "No se pudieron cargar las contraseñas."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await saveBankPassword({ bank_name: bankName.trim(), password });
      setBankName("");
      setPassword("");
      setShowPassword(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo guardar la contraseña."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    const ok = await confirm({
      title: `¿Borrar la contraseña de ${item.bank_name}?`,
      confirmLabel: "Borrar",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteBankPassword(item.id);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo borrar la contraseña."));
    }
  };

  return (
    <Card id="contrasenas" title="PDFs con contraseña" className="scroll-mt-24">
      <p className="text-sm text-slate-400">
        Algunos bancos protegen el PDF (Santander usa tu cédula). Guardá la contraseña y la usamos
        cuando llega por mail.
      </p>

      {items.length > 0 && (
        <ul className="mt-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 border-b border-slate-800 py-2.5 last:border-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-400">
                <Icon d={KEY_ICON} size={15} />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.bank_name}</span>
              <span className="shrink-0 text-sm tracking-widest text-slate-500" aria-hidden="true">
                ••••••
              </span>
              <IconButton d={ICONS.trash} label={`Borrar la contraseña de ${item.bank_name}`} onClick={() => remove(item)} danger />
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
        <input
          className={`${INPUT_CLASS} w-full`}
          name="bank-name"
          autoComplete="off"
          aria-label="Banco"
          placeholder="Banco (ej. Santander)"
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          maxLength={100}
          required
        />
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              className={`${INPUT_CLASS} w-full pr-11`}
              type={showPassword ? "text" : "password"}
              name="bank-pdf-password"
              autoComplete="new-password"
              aria-label="Contraseña"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={200}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-slate-50"
            >
              <EyeIcon crossed={showPassword} />
            </button>
          </div>
          <button type="submit" disabled={saving || !bankName.trim() || !password} className={BUTTON_CLASS}>
            {saving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
      <p className="mt-2 text-xs text-slate-500">
        Se guarda cifrada y no se puede volver a ver; solo reemplazar o borrar. Si ya hay una para
        ese banco, se reemplaza.
      </p>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </Card>
  );
}

export default BankPasswords;
