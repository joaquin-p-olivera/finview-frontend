import { Link } from "react-router-dom";
import AppHeader from "../components/common/AppHeader";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import FinviewTour, { PageLink } from "../components/help/FinviewTour";
import { useAuthStore } from "../store/authStore";

// What Finview is and how to use it, kept short. Public, so it can be read
// from the login page too; the links to the pages only work once logged in.

function HelpPage() {
  const isAuthenticated = useAuthStore((s) => !!s.accessToken);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      {isAuthenticated ? (
        <AppHeader
          links={[
            { to: "/dashboard", label: "Dashboard" },
            { to: "/reports", label: "Reportes" },
            { to: "/evolution", label: "Evolución" },
            { to: "/purchase", label: "Compras" },
          ]}
          showUpload
          showLogout
        />
      ) : (
        <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 md:px-6 md:py-4">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle variant="icon" />
            <Link
              to="/login"
              className="rounded-full bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-400"
            >
              Iniciar sesión
            </Link>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-8 md:px-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">
            Tus gastos, <span className="text-indigo-400">claros y en orden</span>.
          </h1>
          <p className="mx-auto mt-2 max-w-md text-slate-400">
            Finview te muestra en qué se va la plata: lo que gastás con la tarjeta y lo que dejás en
            el súper.
          </p>
        </div>

        <FinviewTour />

        <section className="rounded-2xl border border-slate-800 bg-slate-900 light:shadow-xs p-5 md:p-6">
          <h2 className="mb-3 font-semibold">Truquitos</h2>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <span className="text-slate-200">¿Escribiste “Coca” y “Coca Cola”?</span> En Productos,
              “Unir con…” los junta en uno.
            </li>
            <li>
              <span className="text-slate-200">¿Productos sin categoría?</span> “Categorizar con IA” y
              listo.
            </li>
            <li>
              <span className="text-slate-200">¿Necesitás los datos en Excel?</span>{" "}
              <PageLink to="/transactions">Transacciones</PageLink> tiene “Exportar CSV”.
            </li>
            <li>
              <span className="text-slate-200">¿El banco te manda el PDF con contraseña?</span>{" "}
              Guardala en <PageLink to="/email-import">Importar por mail</PageLink> y lo abrimos solos.
            </li>
            <li>
              <span className="text-slate-200">¿Dónde está más barata la leche?</span> Preguntáselo
              a tus compras, en <PageLink to="/purchase/analysis">Análisis</PageLink>.
            </li>
          </ul>
        </section>
      </main>
      <footer className="pb-8 text-center text-xs text-slate-500">
        <Link to="/privacidad" className="hover:text-slate-300">
          Privacidad
        </Link>
      </footer>
    </div>
  );
}

export default HelpPage;
