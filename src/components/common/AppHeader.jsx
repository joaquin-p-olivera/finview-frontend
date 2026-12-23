import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { displayFullName, initialsName } from "../../store/userName";

// Top bar shared by the main pages.
// - Desktop: logo, the main sections as pills (the current one highlighted),
//   "Subir estado", the theme picker and an avatar menu (user, Mi perfil, privacy, logout).
// - Phones: logo and theme picker on top, and a tab bar at the bottom with
//   Inicio, Movimientos, a round "+" to upload a statement, Compras and "Más",
//   which opens a sheet with the rest (Pagos, Reportes, Evolución, Ayuda, theme, user).
// Links a page passes that aren't main sections (e.g. Listas, Productos in
// Compras) show as a second row of pills under the bar.
const MAIN_LINKS = [
  { to: "/", label: "Inicio", match: ["/", "/dashboard"] },
  { to: "/transactions", label: "Transacciones" },
  { to: "/payments", label: "Pagos" },
  { to: "/reports", label: "Reportes" },
  { to: "/evolution", label: "Evolución" },
  { to: "/purchase", label: "Compras" },
  { to: "/help", label: "Ayuda" },
];
const MAIN_PATHS = ["/", "/dashboard", ...MAIN_LINKS.map((l) => l.to)];

const isActive = (link, pathname) =>
  link.match ? link.match.includes(pathname) : pathname === link.to || pathname.startsWith(`${link.to}/`);

function Icon({ d, size = 22, strokeWidth = 1.8 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  cart: "M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.4a1 1 0 0 0 1-.8L21 8H6.2M9 20.5h.01M18 20.5h.01",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  plus: "M12 5v14M5 12h14",
  upload: "M12 16V4M6 10l6-6 6 6M4 20h16",
};

function Avatar({ name, size = 36 }) {
  // "Ana Pérez" -> AP; a single word (e.g. the username) -> its first two characters
  const words = (name || "").split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "").slice(0, 2)).toUpperCase() || "?";
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-hero text-xs font-semibold text-white"
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}

function AvatarMenu({ username, avatarName, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Cuenta: ${username}`}
        className="rounded-full hover:opacity-90"
      >
        <Avatar name={avatarName} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-slate-800 bg-slate-900 p-1 shadow-lg">
          <p className="truncate px-3 pt-2 pb-2 text-sm text-slate-400">{username}</p>
          <Link role="menuitem" to="/profile" className="flex rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
            Mi perfil
          </Link>
          <Link role="menuitem" to="/privacy" className="flex rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
            Privacidad
          </Link>
          <button role="menuitem" type="button" onClick={onLogout} className="flex w-full rounded-lg px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800">
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}

function AppHeader({ links = [] }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const username = user ? displayFullName(user) : "Sesión iniciada";
  const avatarName = user ? initialsName(user) : "";
  const subLinks = links.filter((link) => !MAIN_PATHS.includes(link.to));
  const tabs = [
    { to: "/", label: "Inicio", icon: "home", match: ["/", "/dashboard"] },
    { to: "/transactions", label: "Movim.", icon: "list" },
    null,
    { to: "/purchase", label: "Compras", icon: "cart" },
  ];
  const moreLinks = MAIN_LINKS.filter((l) => ["/payments", "/reports", "/evolution", "/help"].includes(l.to));
  const moreActive = moreLinks.some((l) => isActive(l, pathname));

  return (
    <>
      <header className="relative z-30">
        <div className="flex items-center gap-4 px-4 pt-4 pb-2 md:px-6 md:pt-5">
          <Link to="/" aria-label="Finview, ir al inicio" className="shrink-0 rounded-md hover:opacity-80">
            <Logo />
          </Link>

          <nav aria-label="Principal" className="mx-auto hidden items-center gap-1 rounded-full border border-slate-800 bg-slate-900 p-1 light:shadow-xs lg:flex">
            {MAIN_LINKS.map((link) => {
              const active = isActive(link, pathname);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                    active ? "bg-indigo-500/15 text-indigo-300" : "text-slate-400 hover:text-slate-50"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto hidden items-center gap-2 md:flex lg:ml-0">
            <nav aria-label="Principal" className="mr-2 flex items-center gap-3 text-sm lg:hidden">
              {MAIN_LINKS.map((link) => (
                <Link key={link.to} to={link.to} className={isActive(link, pathname) ? "font-medium text-indigo-300" : "text-slate-400 hover:text-slate-50"}>
                  {link.label}
                </Link>
              ))}
            </nav>
            <Link
              to="/upload"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-indigo-500 px-4 text-sm font-semibold text-white hover:bg-indigo-400"
            >
              <Icon d={ICONS.upload} size={16} strokeWidth={2.2} />
              Subir estado
            </Link>
            <ThemeToggle />
            <AvatarMenu username={username} avatarName={avatarName} onLogout={logout} />
          </div>

          <div className="ml-auto md:hidden">
            <ThemeToggle />
          </div>
        </div>

        {subLinks.length > 0 && (
          <nav aria-label="Secciones" className="flex gap-2 overflow-x-auto px-4 pt-2 pb-1 [scrollbar-width:none] md:px-6">
            {subLinks.map((link) => {
              const active = isActive(link, pathname);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                    active
                      ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-300"
                      : "border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-50"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {/* Phones: bottom tab bar */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 light:bg-black/30 md:hidden" onClick={() => setMoreOpen(false)} aria-hidden="true" />
      )}
      {moreOpen && (
        <nav
          id="app-more-menu"
          aria-label="Más opciones"
          className="fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-50 flex flex-col rounded-2xl border border-slate-800 bg-slate-900 p-2 shadow-xl md:hidden"
        >
          {[...moreLinks, ...subLinks].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMoreOpen(false)}
              className={`flex h-12 items-center rounded-xl px-3 text-[15px] ${
                isActive(link, pathname) ? "bg-indigo-500/15 text-indigo-300" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="my-2 h-px bg-slate-800" />
          <div className="px-3 pt-1 pb-3">
            <span className="mb-2 block text-sm text-slate-400">Tema</span>
            <ThemeToggle variant="segmented" />
          </div>
          <div className="flex items-center gap-3 px-3 pt-1 pb-1">
            <Link to="/profile" onClick={() => setMoreOpen(false)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl hover:opacity-90">
              <Avatar name={avatarName} size={32} />
              <span className="min-w-0 flex-1 truncate text-sm text-slate-400">{username}</span>
            </Link>
            <button onClick={logout} className="h-10 shrink-0 rounded-full border border-slate-700 px-4 text-sm text-slate-300 hover:bg-slate-800">
              Cerrar sesión
            </button>
          </div>
          <div className="mt-2 flex gap-4 px-3 pb-1 text-xs">
            <Link to="/profile" onClick={() => setMoreOpen(false)} className="text-slate-400 hover:text-slate-200">
              Mi perfil
            </Link>
            <Link to="/privacy" onClick={() => setMoreOpen(false)} className="text-slate-500 hover:text-slate-300">
              Privacidad
            </Link>
          </div>
        </nav>
      )}
      <nav
        id="app-bottom-nav"
        aria-label="Principal"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex items-center justify-around rounded-[22px] border border-slate-800 bg-slate-900 px-2 py-2 shadow-[0_4px_16px_rgba(0,0,0,.25)] light:shadow-[0_4px_16px_rgba(0,0,0,.08)] md:hidden"
      >
        {tabs.map((tab) =>
          tab ? (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={isActive(tab, pathname) ? "page" : undefined}
              className={`flex w-16 flex-col items-center gap-0.5 text-[11px] font-medium ${
                isActive(tab, pathname) ? "text-indigo-300" : "text-slate-500"
              }`}
            >
              <Icon d={ICONS[tab.icon]} />
              {tab.label}
            </Link>
          ) : (
            <Link
              key="upload"
              to="/upload"
              aria-label="Subir estado de cuenta"
              className="-mt-7 inline-flex h-14 w-14 items-center justify-center rounded-full bg-hero text-white ring-4 ring-slate-950"
            >
              <Icon d={ICONS.plus} size={26} strokeWidth={2.4} />
            </Link>
          )
        )}
        <button
          type="button"
          onClick={() => setMoreOpen((o) => !o)}
          aria-expanded={moreOpen}
          aria-controls="app-more-menu"
          className={`flex w-16 flex-col items-center gap-0.5 text-[11px] font-medium ${
            moreOpen || moreActive ? "text-indigo-300" : "text-slate-500"
          }`}
        >
          <Icon d={ICONS.more} strokeWidth={3} />
          Más
        </button>
      </nav>
    </>
  );
}

export default AppHeader;
