import Logo from "../common/Logo";
import ThemeToggle from "../common/ThemeToggle";

// Frame for login and register: on wide screens a gradient panel with what
// Finview does next to the form; on phones the gradient is a band on top and
// the form card overlaps it.
const POINTS = [
  "Itaú y Santander, en pesos y dólares",
  "Categorías automáticas que podés corregir",
  "Tus compras del súper, con precios e inflación",
];

function AuthLayout({ children }) {
  return (
    <div className="relative grid min-h-screen bg-slate-950 lg:grid-cols-2">
      <div className="absolute right-4 top-4 z-10 lg:right-6 lg:top-6">
        <ThemeToggle variant="icon" />
      </div>
      <div className="relative overflow-hidden bg-hero px-6 pt-8 pb-24 text-white lg:m-4 lg:rounded-3xl lg:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-10 h-80 w-80 rounded-full bg-white/5" aria-hidden="true" />
        <div className="relative flex items-center gap-2">
          <Logo showName={false} />
          <span className="text-lg font-bold">Finview</span>
        </div>
        <p className="relative mt-8 text-[30px] font-bold leading-tight tracking-tight lg:mt-24 lg:text-[44px]">
          Tus gastos,
          <br />
          claros y en orden.
        </p>
        <p className="relative mt-3 max-w-md text-white/80 lg:text-lg">
          Subí el estado de cuenta o reenviá el mail del banco. Finview lo ordena por vos.
        </p>
        <ul className="relative mt-8 hidden space-y-3 text-[15px] lg:block">
          {POINTS.map((text) => (
            <li key={text} className="flex items-center gap-3">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/20" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5L20 7" />
                </svg>
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative -mt-16 flex items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl shadow-black/20 light:shadow-black/5 md:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
