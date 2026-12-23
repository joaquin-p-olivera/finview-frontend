import { Link } from "react-router-dom";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import { Icon } from "../components/help/HelpParts";

// Home page for visitors who aren't logged in: what Finview is, a preview of
// the dashboard, how it works, what it shows, and the way in. The preview is
// drawn with sample numbers, it isn't anyone's data.

const TRUST = ["El PDF no se guarda", "Pesos y dólares por separado", "El carrito anda sin señal"];

const STEPS = [
  {
    icon: "file",
    tone: "indigo",
    title: "Subí el estado de cuenta",
    text: "El PDF del banco, tal cual llega. O reenviá el mail a tu dirección de Finview y llega solo.",
  },
  {
    icon: "sparkles",
    tone: "pink",
    title: "Lo leemos, vos le das el OK",
    text: "La IA saca cada gasto y le pone categoría. Corregís lo que quieras y confirmás.",
  },
  {
    icon: "chart",
    tone: "emerald",
    title: "Mirá a dónde fue la plata",
    text: "Por categoría, mes, banco y comercio. Y cómo cambia cada categoría mes a mes.",
  },
];

const SAMPLE_CATEGORIES = [
  ["Supermercado", 82, "bg-indigo-500"],
  ["Restaurantes", 50, "bg-violet-500"],
  ["Servicios", 41, "bg-sky-500"],
];

function CallToAction({ center = false }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row ${center ? "sm:justify-center" : ""}`}>
      <Link
        to="/register"
        className="inline-flex h-12 items-center justify-center rounded-full bg-indigo-500 px-6 text-[15px] font-semibold text-white hover:bg-indigo-400"
      >
        Crear cuenta
      </Link>
      <Link
        to="/login"
        className="inline-flex h-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-6 text-[15px] font-semibold text-slate-50 hover:bg-slate-800"
      >
        Ya tengo cuenta
      </Link>
    </div>
  );
}

// Sample dashboard: the gradient card plus a categories card, slightly overlapped.
function Preview() {
  const bars = [62, 48, 70, 84, 58, 46];
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
      <div className="relative overflow-hidden rounded-3xl bg-hero p-6 text-white shadow-2xl shadow-indigo-950/40 light:shadow-indigo-500/20">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/[.08]" />
        <p className="relative text-sm text-white/80">Gastaste este mes</p>
        <p className="relative mt-1 text-[40px] font-bold leading-none tracking-tight">$ 38.450</p>
        <p className="relative mt-3 text-sm text-white/80">
          <span className="font-semibold text-white">6,7% menos</span> que el mes anterior
        </p>
        <div className="relative mt-6 flex h-24 items-end gap-3 sm:gap-4">
          {bars.map((h, i) => (
            <span key={i} className={`flex-1 rounded-md ${i === bars.length - 1 ? "bg-white" : "bg-white/25"}`} style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="relative mt-2 flex justify-between gap-3 pb-6 text-[11px] text-white/70 sm:gap-4">
          {["jul", "ago", "set", "oct", "nov", "dic"].map((m) => (
            <span key={m} className="flex-1 text-center">{m}</span>
          ))}
        </div>
      </div>
      <div className="relative -mt-8 ml-auto w-[85%] rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl shadow-black/30 light:shadow-black/10 sm:w-[75%]">
        <p className="mb-3 text-sm font-bold">Por categoría</p>
        <ul className="space-y-2.5">
          {SAMPLE_CATEGORIES.map(([name, width, color]) => (
            <li key={name}>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{name}</span>
                <span className="font-semibold text-slate-50">$ {Math.round(width * 144).toLocaleString("es-UY")}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-800">
                <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${width}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Feature({ icon, tone, title, children, visual, className = "" }) {
  return (
    <div className={`flex flex-col rounded-2xl border border-slate-800 bg-slate-900 p-6 light:shadow-xs ${className}`}>
      <Icon name={icon} tone={tone} />
      <h3 className="mt-4 text-base font-bold">{title}</h3>
      <p className="mt-1 text-sm text-slate-400">{children}</p>
      {visual && <div className="mt-5 flex-1">{visual}</div>}
    </div>
  );
}

function CartVisual() {
  const items = [
    ["Leche entera 1L", ["x4", "$ 52 c/u"], "$ 208"],
    ["Yerba 1kg", ["x1"], "$ 259"],
    ["Bananas (kg)", ["x2", "$ 89 c/u"], "$ 178"],
  ];
  return (
    <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950 text-xs" aria-hidden="true">
      {items.map(([name, qty, total]) => (
        <li key={name} className="flex items-center justify-between gap-3 px-3 py-2">
          <span>
            <span className="block font-medium text-slate-50">{name}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-slate-500">
              <span className="rounded-full border border-current px-1.5 text-[10px] leading-4">{qty[0]}</span>
              {qty[1] && <span>{qty[1]}</span>}
            </span>
          </span>
          <span className="font-semibold text-slate-50">{total}</span>
        </li>
      ))}
    </ul>
  );
}

function PriceVisual() {
  return (
    <div className="space-y-2 text-xs" aria-hidden="true">
      {[
        ["Yerba 1kg", "$ 239 → $ 259", "↑ 8,4%", "text-red-400 bg-red-500/10"],
        ["Carne picada (kg)", "$ 429 → $ 399", "↓ 7,0%", "text-emerald-400 bg-emerald-500/10"],
      ].map(([name, change, pct, tone]) => (
        <div key={name} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
          <span>
            <span className="block font-medium text-slate-50">{name}</span>
            <span className="text-slate-500">{change}</span>
          </span>
          <span className={`rounded-full px-2 py-0.5 font-semibold ${tone}`}>{pct}</span>
        </div>
      ))}
    </div>
  );
}

function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-4 md:px-6 md:pt-6">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm text-slate-400 md:flex">
          <a href="#como-funciona" className="hover:text-slate-50">Cómo funciona</a>
          <a href="#que-ves" className="hover:text-slate-50">Qué te muestra</a>
          <Link to="/privacy" className="hover:text-slate-50">Privacidad</Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/login"
            className="inline-flex h-9 items-center rounded-full border border-slate-700 bg-slate-900 px-4 text-sm font-medium text-slate-50 hover:bg-slate-800"
          >
            Iniciar sesión
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 md:px-6 md:pt-20 lg:grid-cols-2 lg:gap-16 lg:pb-24">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Itaú y Santander, en pesos y dólares
            </span>
            <h1 className="mt-5 text-[40px] font-bold leading-[1.05] tracking-tight md:text-[56px]">
              Tus gastos,
              <br />
              <span className="text-indigo-400">claros y en orden</span>.
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-[17px] text-slate-400 lg:mx-0">
              Subí el estado de cuenta de la tarjeta, anotá lo que comprás en el súper y Finview te
              muestra en qué se va la plata.
            </p>
            <div className="mt-8 flex justify-center lg:justify-start">
              <CallToAction />
            </div>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-400 lg:justify-start">
              {TRUST.map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <Preview />
        </section>

        {/* How it works */}
        <section id="como-funciona" className="border-y border-slate-800 bg-slate-900/40 py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <p className="text-center text-sm font-semibold text-indigo-400">Cómo funciona</p>
            <h2 className="mt-2 text-center text-[28px] font-bold tracking-tight md:text-[36px]">De PDF a gráfico en tres pasos</h2>
            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative rounded-2xl border border-slate-800 bg-slate-900 p-6 light:shadow-xs">
                  <span className="absolute right-6 top-6 text-sm font-bold text-slate-600">0{i + 1}</span>
                  <Icon name={s.icon} tone={s.tone} />
                  <h3 className="mt-4 text-base font-bold">{s.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* What you see */}
        <section id="que-ves" className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
          <p className="text-center text-sm font-semibold text-indigo-400">Qué te muestra</p>
          <h2 className="mt-2 text-center text-[28px] font-bold tracking-tight md:text-[36px]">La tarjeta y el súper, en un solo lugar</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <Feature icon="cart" tone="indigo" title="El súper, anotado" visual={<CartVisual />} className="md:col-span-1">
              Arrancá un carrito, anotá producto y precio mientras comprás y finalizá en la caja. Te sugiere lo que compraste antes.
            </Feature>
            <Feature icon="trend" tone="amber" title="Qué subió de precio" visual={<PriceVisual />}>
              Cada producto contra tu compra anterior, y tu propia inflación de supermercado.
            </Feature>
            <div className="grid gap-5">
              <Feature icon="tag" tone="pink" title="Categorías automáticas">
                Cada gasto y cada producto con su categoría. Si algo no te cierra, lo cambiás.
              </Feature>
              <Feature icon="offline" tone="sky" title="Anda sin señal">
                En el súper el carrito sigue funcionando y se guarda cuando vuelve la conexión.
              </Feature>
            </div>
          </div>
        </section>

        {/* Final call */}
        <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6 md:pb-20">
          <div className="rounded-3xl border border-slate-800 bg-slate-900 px-6 py-12 text-center light:shadow-xs md:py-16">
            <div className="flex justify-center"><Logo showName={false} /></div>
            <h2 className="mt-4 text-[28px] font-bold tracking-tight md:text-[36px]">¿Arrancamos?</h2>
            <p className="mt-2 mb-8 text-slate-400">Creás la cuenta en un minuto, con tu email o con Google.</p>
            <CallToAction center />
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-slate-800 px-4 py-8 text-sm text-slate-500 sm:flex-row md:px-6">
        <Logo />
        <div className="flex gap-5">
          <Link to="/help" className="hover:text-slate-300">Ayuda</Link>
          <Link to="/privacy" className="hover:text-slate-300">Privacidad</Link>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
