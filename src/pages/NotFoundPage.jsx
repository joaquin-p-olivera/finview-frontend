import { Link, useLocation, useNavigate } from "react-router-dom";
import AppHeader from "../components/common/AppHeader";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import { useAuthStore } from "../store/authStore";

// Shown for any path no route matches (Netlify serves index.html for every
// URL, so without it an unknown path rendered an empty page). Logged in it
// offers the dashboard and going back; logged out, the home and the login.

const primary =
  "inline-flex h-12 items-center justify-center rounded-full bg-indigo-500 px-6 text-[15px] font-semibold text-white hover:bg-indigo-400";
const secondary =
  "inline-flex h-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-6 text-[15px] font-semibold text-slate-50 hover:bg-slate-800";

// The logo's magnifying glass, big, looking at a line that breaks off.
function LostIllustration() {
  return (
    <svg viewBox="0 0 240 170" className="mx-auto h-auto w-56 md:w-64" aria-hidden="true">
      <path d="M10 130 50 104 80 116 112 80" fill="none" stroke="var(--color-emerald-400)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M112 80 140 92 170 70 230 40" fill="none" stroke="var(--color-slate-700)" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 12" />
      <circle cx="128" cy="78" r="46" fill="var(--color-slate-900)" fillOpacity=".55" stroke="var(--color-indigo-400)" strokeWidth="9" />
      <path d="M161 111 196 146" stroke="var(--color-indigo-400)" strokeWidth="12" strokeLinecap="round" />
      <text x="128" y="94" textAnchor="middle" fontSize="44" fontWeight="800" fill="var(--color-indigo-300)" fontFamily="inherit">?</text>
    </svg>
  );
}

function NotFoundPage() {
  const isAuthenticated = useAuthStore((s) => !!s.accessToken);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // A link opened in a new tab has nothing to go back to.
  const canGoBack = window.history.state?.idx > 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      {isAuthenticated ? (
        <AppHeader showUpload />
      ) : (
        <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 md:px-6 md:pt-5">
          <Link to="/"><Logo /></Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="rounded-full bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400">
              Iniciar sesión
            </Link>
          </div>
        </header>
      )}

      <main className="mx-auto flex max-w-xl flex-col items-center px-4 pt-14 pb-28 text-center md:pt-24">
        <LostIllustration />
        <p className="mt-8 text-sm font-semibold tracking-widest text-indigo-400">ERROR 404</p>
        <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight md:text-4xl">No encontramos esta página</h1>
        <p className="mt-3 text-slate-400 md:text-lg">
          La dirección{" "}
          <code className="rounded-md border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[0.9em] break-all text-slate-300">
            {pathname}
          </code>{" "}
          no existe. Revisa que esté bien escrita o seguí desde acá.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className={primary}>Ir al dashboard</Link>
              {canGoBack && (
                <button type="button" onClick={() => navigate(-1)} className={secondary}>Volver atrás</button>
              )}
            </>
          ) : (
            <>
              <Link to="/" className={primary}>Ir al inicio</Link>
              <Link to="/login" className={secondary}>Iniciar sesión</Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default NotFoundPage;
