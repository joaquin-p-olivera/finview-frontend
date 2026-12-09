import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AppHeader from "../components/common/AppHeader";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import { Card, Icon as LineIcon, PageTitle } from "../components/common/PageParts";
import { Icon, LinkedContext, PageLink } from "../components/help/HelpParts";
import { useAuthStore } from "../store/authStore";

// How Finview works, step by step, with a small preview of what each step
// looks like in the app. Two tabs: card statements and the supermarket
// (#super opens the second one). Public, so it can be read from the login
// page too; the links to the pages only work once logged in.

const ARROW = "M5 12h14M13 6l6 6-6 6";

function GoLink({ to, children }) {
  const linked = useAuthStore((s) => !!s.accessToken);
  if (!linked) return null;
  return (
    <Link to={to} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-indigo-300 hover:text-indigo-200">
      {children}
      <LineIcon d={ARROW} size={14} />
    </Link>
  );
}

// Previews: tiny versions of the real screens, drawn with the app's own classes
function Preview({ children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs ${className}`} aria-hidden="true">
      {children}
    </div>
  );
}

function Row({ children, className = "" }) {
  return <div className={`flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2 ${className}`}>{children}</div>;
}

function Chip({ color, children }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

const UploadPreview = () => (
  <Preview>
    <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-slate-700 px-4 py-5 text-center">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-hero text-white">
        <LineIcon d="M12 16V4M6 10l6-6 6 6M4 20h16" size={16} />
      </span>
      <p className="mt-2 font-semibold">Arrastrá el PDF acá</p>
    </div>
  </Preview>
);

const ReviewPreview = () => (
  <Preview className="space-y-1.5">
    <Row><span className="font-semibold">Tienda Inglesa</span><Chip color="#6366f1">Supermercado</Chip></Row>
    <Row><span className="font-semibold">PedidosYa</span><Chip color="#8b5cf6">Restaurantes</Chip></Row>
    <Row><span className="font-semibold">UTE</span><Chip color="#ec4899">Servicios</Chip></Row>
  </Preview>
);

const DashboardPreview = () => (
  <div className="rounded-xl bg-hero p-4 text-white" aria-hidden="true">
    <p className="text-[11px] text-white/80">Gastaste este mes</p>
    <p className="text-2xl font-bold">$ 38.450</p>
    <svg viewBox="0 0 200 40" className="mt-2 h-8 w-full">
      <path d="M0 30 C20 20 30 34 50 26 S80 10 100 22 S140 6 160 18 S190 4 200 10" fill="none" stroke="white" strokeWidth="2" />
    </svg>
  </div>
);

const StartCartPreview = () => (
  <div className="rounded-xl bg-hero p-4 text-white" aria-hidden="true">
    <p className="text-[11px] text-white/80">¿Arrancás una compra?</p>
    <div className="mt-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px]">Tienda Inglesa</div>
    <div className="mt-2 inline-flex rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4338ca]">Iniciar carrito</div>
  </div>
);

const CartPreview = () => (
  <Preview className="space-y-1.5">
    <Row><span>2 × Leche 1 L</span><span className="font-semibold">$ 196</span></Row>
    <Row><span>1 × Yerba 1 kg</span><span className="font-semibold">$ 289</span></Row>
    <Row className="bg-indigo-500! font-semibold text-white"><span>Total</span><span>$ 485</span></Row>
  </Preview>
);

const HistoryPreview = () => (
  <Preview className="space-y-1.5">
    {[["Tienda Inglesa", "6 dic", "$ 3.480"], ["Disco", "2 dic", "$ 1.240"]].map(([store, date, total]) => (
      <Row key={store}>
        <span className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-800 font-bold text-slate-400">{store[0]}</span>
          <span>
            <span className="block font-semibold">{store}</span>
            <span className="block text-[10px] text-slate-500">{date}</span>
          </span>
        </span>
        <span className="font-semibold">{total}</span>
      </Row>
    ))}
  </Preview>
);

function Step({ n, title, children, preview, link }) {
  return (
    <li className="relative grid grid-cols-1 gap-4 pl-12 md:grid-cols-[1fr_16rem] md:items-center">
      <span className="absolute top-0 left-0 inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500 text-sm font-bold text-white">{n}</span>
      <div>
        <p className="font-bold">{title}</p>
        <p className="mt-1 text-sm text-slate-400">{children}</p>
        {link}
      </div>
      {preview}
    </li>
  );
}

function Steps({ children }) {
  return (
    <Card padding="p-5 md:p-8">
      <ol className="relative space-y-8 before:absolute before:top-4 before:bottom-4 before:left-4 before:w-px before:bg-slate-800">{children}</ol>
    </Card>
  );
}

function CardTab({ onSuper }) {
  return (
    <>
      <Steps>
        <Step n={1} title="Subí el PDF del banco" preview={<UploadPreview />} link={<GoLink to="/upload">Subir estado</GoLink>}>
          El estado de cuenta tal cual llega. También podés reenviar el mail del banco a tu dirección de Finview
          (<PageLink to="/email-import">Importar por mail</PageLink>) y se carga solo.
        </Step>
        <Step n={2} title="Revisá y confirmá" preview={<ReviewPreview />}>
          Finview saca cada gasto y le pone categoría. Cambiá lo que no te cierre y guardá.
        </Step>
        <Step n={3} title="Mirá a dónde fue todo" preview={<DashboardPreview />} link={<GoLink to="/">Ir al inicio</GoLink>}>
          En el inicio, <PageLink to="/reports">Reportes</PageLink> y <PageLink to="/evolution">Evolución</PageLink>: por
          categoría, mes, banco y comercio. Pesos y dólares, cada uno por su lado.
        </Step>
      </Steps>

      <Card padding="p-5 md:p-6" className="mt-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex-1">
            <p className="font-bold">Y en el súper…</p>
            <p className="mt-1 text-sm text-slate-400">
              Arrancá un carrito, anotá producto y precio mientras comprás, y finalizá en la caja. Funciona sin señal.
            </p>
            <button type="button" onClick={onSuper} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-indigo-300 hover:text-indigo-200">
              Ver el paso a paso del súper
              <LineIcon d={ARROW} size={14} />
            </button>
          </div>
          <div className="md:w-64">
            <CartPreview />
          </div>
        </div>
      </Card>
    </>
  );
}

function SuperTab() {
  return (
    <>
      <Steps>
        <Step n={1} title="Arrancá un carrito" preview={<StartCartPreview />} link={<GoLink to="/purchase">Ir a Compras</GoLink>}>
          En <PageLink to="/purchase">Compras</PageLink>, elegí el súper y tocá Iniciar carrito.
        </Step>
        <Step n={2} title="Anotá mientras comprás" preview={<CartPreview />}>
          Producto, precio y cantidad. Finview te sugiere lo que ya compraste antes, con su último precio.
        </Step>
        <Step n={3} title="Finalizá en la caja" preview={<HistoryPreview />}>
          El carrito queda en tu historial y, con el tiempo, Finview te cuenta en qué gastás, qué subió de precio y en
          qué súper te sale más barato cada cosa (<PageLink to="/purchase/analysis">Análisis</PageLink>).
        </Step>
      </Steps>

      <Card padding="p-5 md:p-6" className="mt-5">
        <div className="flex gap-4">
          <Icon name="offline" tone="sky" />
          <div>
            <p className="font-bold">¿Sin señal en el súper? Tranqui.</p>
            <p className="mt-1 text-sm text-slate-400">
              El carrito y las listas funcionan igual. Lo que anotes queda en el teléfono y se manda solo cuando vuelve la
              conexión. Solo para finalizar el carrito necesitás internet.
            </p>
          </div>
        </div>
      </Card>
    </>
  );
}

const TIPS = [
  ["tag", "pink", "¿“Coca” y “Coca Cola”?", <>En <PageLink to="/purchase/products">Productos</PageLink>, “Unir con…” los junta en uno.</>],
  ["sparkles", "indigo", "¿Productos sin categoría?", <>“Categorizar con IA” y listo.</>],
  ["file", "sky", "¿Los datos en Excel?", <><PageLink to="/transactions">Transacciones</PageLink> tiene “Exportar CSV”.</>],
  ["store", "amber", "¿El PDF viene con contraseña?", <>Guardala en <PageLink to="/email-import">Importar por mail</PageLink> y lo abrimos solos.</>],
  ["trend", "emerald", "¿Dónde está más barata la leche?", <>Preguntáselo a tus compras, en <PageLink to="/purchase/analysis">Análisis</PageLink>.</>],
  ["pencil", "pink", "¿Una compra en la categoría equivocada?", <>En <PageLink to="/transactions">Transacciones</PageLink>, tocá su categoría y cambiala.</>],
];

const TABS = [
  ["tarjeta", "Tarjeta"],
  ["super", "Súper"],
];

function HelpPage() {
  const isAuthenticated = useAuthStore((s) => !!s.accessToken);
  const location = useLocation();
  const navigate = useNavigate();
  const tab = location.hash === "#super" ? "super" : "tarjeta";

  const setTab = (value) => navigate({ hash: value === "super" ? "#super" : "" }, { replace: true });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      {isAuthenticated ? (
        <AppHeader showUpload />
      ) : (
        <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 md:px-6 md:pt-5">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle variant="icon" />
            <Link to="/login" className="rounded-full bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400">
              Iniciar sesión
            </Link>
          </div>
        </header>
      )}

      <LinkedContext.Provider value={isAuthenticated}>
        <main className="mx-auto max-w-4xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
          <PageTitle title="Cómo funciona Finview" subtitle="Dos cosas, en pocos pasos: los gastos de la tarjeta y las compras del súper." />

          <div role="tablist" aria-label="Qué querés ver" className="mb-5 inline-flex gap-0.5 rounded-full border border-slate-800 bg-slate-900 p-0.5 text-sm font-medium">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`rounded-full px-4 py-1.5 ${
                  tab === key ? "bg-slate-800 text-slate-50 light:bg-indigo-500/15 light:text-indigo-300" : "text-slate-400 hover:text-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "super" ? <SuperTab /> : <CardTab onSuper={() => setTab("super")} />}

          <h2 className="mt-8 mb-3 px-1 text-lg font-bold">Truquitos</h2>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:px-0">
            {TIPS.map(([icon, tone, question, answer]) => (
              <Card key={question} padding="p-4" className="w-64 shrink-0 snap-start md:w-auto">
                <Icon name={icon} tone={tone} />
                <p className="mt-3 text-sm font-semibold">{question}</p>
                <p className="mt-0.5 text-sm text-slate-400">{answer}</p>
              </Card>
            ))}
          </div>
        </main>
      </LinkedContext.Provider>

      <footer className="pb-8 text-center text-xs text-slate-500">
        <Link to="/privacidad" className="hover:text-slate-300">
          Privacidad
        </Link>
      </footer>
    </div>
  );
}

export default HelpPage;
