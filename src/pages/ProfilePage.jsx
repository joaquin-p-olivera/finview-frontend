import { useEffect, useState } from "react";
import AppHeader from "../components/common/AppHeader";
import { updateMe } from "../api/auth";
import { getErrorMessage } from "../api/client";
import { useAuthStore } from "../store/authStore";

const NAME_MAX_LENGTH = 100;

const inputClass =
  "w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none";

// "Mi perfil": first and last name, used in the greeting and the account menu.
// Google sign-in fills them; anyone can type or change them here.
function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // The user arrives after the page on a reload.
  useEffect(() => {
    if (!user) return;
    setFirstName(user.first_name || "");
    setLastName(user.last_name || "");
  }, [user]);

  const clean = (value) => value.trim().replace(/\s+/g, " ");
  const changed = !!user && (clean(firstName) !== (user.first_name || "") || clean(lastName) !== (user.last_name || ""));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const updated = await updateMe({ first_name: clean(firstName), last_name: clean(lastName) });
      setUser(updated);
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo guardar tu nombre."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <AppHeader />

      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">Mi perfil</h1>
          <p className="mt-1 text-sm text-slate-400 md:text-[15px]">
            Tu nombre se usa para saludarte. Si no cargás ninguno, usamos tu nombre de usuario.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 light:shadow-xs md:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm text-slate-300">
              Nombre
              <input
                className={inputClass}
                name="given-name"
                autoComplete="given-name"
                placeholder="Ej. Ana"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setSaved(false);
                }}
                maxLength={NAME_MAX_LENGTH}
                disabled={!user}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-slate-300">
              Apellido
              <input
                className={inputClass}
                name="family-name"
                autoComplete="family-name"
                placeholder="Ej. Pérez"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  setSaved(false);
                }}
                maxLength={NAME_MAX_LENGTH}
                disabled={!user}
              />
            </label>
          </div>

          <dl className="grid gap-3 border-t border-slate-800 pt-4 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-slate-500">Usuario</dt>
              <dd className="truncate text-slate-200">{user?.username || "…"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-slate-500">Email</dt>
              <dd className="truncate text-slate-200">{user?.email || "…"}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving || !changed}
              className="h-10 rounded-full bg-indigo-500 px-5 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
            {saved && !changed && <p className="text-sm text-emerald-400" role="status">Listo, guardado.</p>}
            {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
          </div>
        </form>
      </main>
    </div>
  );
}

export default ProfilePage;
