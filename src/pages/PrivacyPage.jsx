import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../components/common/AppHeader";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import { Card, Icon } from "../components/common/PageParts";
import { useAuthStore } from "../store/authStore";

// Privacy policy in plain words. Public: Google's consent screen links here.
// Where people write to; without it the contact box is hidden.
const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL;
// When this text last changed: update it by hand with every change to the policy.
const UPDATED = new Date(2026, 11, 9);
const UPDATED_TEXT = UPDATED.toLocaleDateString("es-UY", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const SECTIONS = [
  {
    id: "que-guardamos",
    title: "Qué guardamos",
    items: [
      "Tu cuenta: email, nombre de usuario, tu nombre y apellido si los cargás, y tu contraseña cifrada, que nadie puede leer. Si entrás con Google, guardamos el identificador que Google le da a tu cuenta, tu email y tu nombre y apellido (que podés cambiar o borrar en Mi perfil), y nada más: nunca vemos tu contraseña de Google.",
      "Tus estados de cuenta ya leídos: banco, período, últimos 4 dígitos de la tarjeta, totales y cada movimiento con su categoría.",
      "Tus compras del súper: carritos, listas, productos, precios, supermercados y categorías.",
      "Si usás el import por mail: el remitente, el asunto y el nombre del archivo de cada mail que procesamos, para mostrarte el historial.",
      "Si guardás contraseñas de PDF por banco: se guardan cifradas y la app nunca te las vuelve a mostrar.",
    ],
  },
  {
    id: "que-no-guardamos",
    title: "Qué no guardamos",
    negative: true,
    items: [
      "Los PDF de tus estados de cuenta: se leen y se descartan; solo quedan los datos que confirmás.",
      "Los mails que reenviás: después de procesarlos se borran de la casilla de import.",
      "No hay publicidad, ni cookies de seguimiento, ni analítica de terceros. El navegador solo guarda tu sesión para que no tengas que entrar cada vez.",
    ],
  },
  {
    id: "con-quien-se-comparte",
    title: "Con quién se comparte",
    items: [
      "Anthropic (Claude): recibe el PDF para leerlo y los nombres de tus productos para categorizarlos. Anthropic no usa esos datos para entrenar sus modelos.",
      "Google: solo si elegís “Continuar con Google”, para confirmar quién sos. Y si importás por mail, tus mails llegan a una casilla de Gmail.",
      "Render y Netlify: alojan la base de datos, el servidor y la página.",
      "Resend: envía los avisos por mail cuando llega un estado de cuenta.",
      "No vendemos ni cedemos tus datos a nadie más.",
    ],
  },
  {
    id: "tus-datos",
    title: "Tus datos son tuyos",
    items: [
      "Podés editar o borrar movimientos, categorías y carritos desde la app, y exportar tus movimientos a CSV en Transacciones.",
      "Podés apagar los avisos por mail desde Importar por mail.",
      "Para borrar tu cuenta con todos sus datos, escribinos y lo hacemos.",
    ],
  },
];

const ICONS = {
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  noEye:
    "M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.8M6.6 6.6C3.7 8.4 2 12 2 12s3.5 6 10 6a9.7 9.7 0 0 0 5.4-1.6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
  share:
    "M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM7.7 10.7l8.6-3.4M7.7 13.3l8.6 3.4",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  check: "M5 12.5 10 17 19 7",
  x: "M6 6l12 12M18 6 6 18",
};
const SECTION_ICONS = {
  "que-guardamos": ICONS.lock,
  "que-no-guardamos": ICONS.trash,
  "con-quien-se-comparte": ICONS.share,
  "tus-datos": ICONS.user,
};

// The three things people most want to know, on the highlighted card.
const PROMISES = [
  [ICONS.trash, "Tus PDF no se guardan", "Se leen, se descartan y quedan solo los datos que confirmás."],
  [ICONS.noEye, "Sin publicidad ni rastreo", "Ni cookies de seguimiento ni analítica de terceros."],
  [ICONS.user, "Tus datos son tuyos", "Editalos, exportalos o pedí que borremos tu cuenta."],
];

const CONTACT_ID = "contacto";

// Index entry of the section being read, for the side index on desktop.
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-15% 0px -60% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids.join(",")]);
  return active;
}

function PrivacyPage() {
  const isAuthenticated = useAuthStore((s) => !!s.accessToken);
  const index = [
    ...SECTIONS.map((s) => [s.id, s.title]),
    ...(CONTACT_EMAIL ? [[CONTACT_ID, "Contacto"]] : []),
  ];
  const active = useActiveSection(index.map(([id]) => id));

  const goTo = (event, id) => {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      {isAuthenticated ? (
        <AppHeader showUpload />
      ) : (
        <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 md:px-6 md:pt-5">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="rounded-full bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400">
              Iniciar sesión
            </Link>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-10 md:px-6 md:pt-8">
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-hero p-6 text-white md:p-8">
          <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-white/10" aria-hidden="true" />
          <p className="relative text-sm text-white/80">Privacidad · actualizada el {UPDATED_TEXT}</p>
          <h1 className="relative mt-1 text-[28px] font-bold leading-tight tracking-tight md:text-[36px]">
            Lo justo para mostrarte
            <br className="hidden md:block" /> en qué se va tu plata.
          </h1>
          <ul className="relative mt-6 grid gap-3 md:grid-cols-3">
            {PROMISES.map(([icon, title, text]) => (
              <li key={title} className="rounded-xl bg-white/10 p-4">
                <Icon d={icon} size={20} />
                <p className="mt-2 font-semibold">{title}</p>
                <p className="text-sm text-white/75">{text}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
          <nav aria-label="En esta página" className="hidden lg:block">
            <div className="sticky top-6 space-y-1 text-sm">
              <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">En esta página</p>
              {index.map(([id, title]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  onClick={(e) => goTo(e, id)}
                  aria-current={active === id ? "true" : undefined}
                  className={`block rounded-full px-3 py-1.5 ${
                    active === id ? "bg-slate-800 font-medium text-slate-50" : "text-slate-400 hover:text-slate-50"
                  }`}
                >
                  {title}
                </a>
              ))}
            </div>
          </nav>

          <div className="space-y-4">
            {SECTIONS.map((section) => (
              <Card key={section.id} id={section.id} className="scroll-mt-6">
                <div className="mb-3 flex items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
                    <Icon d={SECTION_ICONS[section.id]} size={18} />
                  </span>
                  <h2 className="text-lg font-bold">{section.title}</h2>
                </div>
                <ul className="space-y-2.5 text-[15px] leading-relaxed text-slate-400">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span
                        className={`mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          section.negative ? "bg-emerald-500/15 text-emerald-400" : "bg-indigo-500/15 text-indigo-300"
                        }`}
                        aria-hidden="true"
                      >
                        <Icon d={section.negative ? ICONS.x : ICONS.check} size={10} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}

            {CONTACT_EMAIL && (
              <Card id={CONTACT_ID} className="scroll-mt-6 border-indigo-500/30 !bg-indigo-500/10">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                    <Icon d={ICONS.mail} />
                  </span>
                  <div className="flex-1">
                    <h2 className="font-bold">¿Dudas o querés borrar tu cuenta?</h2>
                    <p className="text-sm text-slate-400">
                      Escribinos a{" "}
                      <a href={`mailto:${CONTACT_EMAIL}`} className="text-indigo-300 hover:text-indigo-200">
                        {CONTACT_EMAIL}
                      </a>
                      . Si cambia algo de esta página, lo vas a ver acá con la fecha nueva.
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default PrivacyPage;
