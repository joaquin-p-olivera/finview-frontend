/*
  "Abrir Mercado Pago / Santander" next to a pending payment, from its
  payment_method. Only these three are recognized; any other method (or none)
  shows no button.

  - Android: an intent:// link with the app's package opens the installed app
    (on its home screen) and falls back to the website when it isn't installed.
  - iPhone / iPad: Mercado Pago opens with its mercadopago:// scheme; when that
    doesn't work (or for the Santander apps, whose schemes aren't public) we go
    to the App Store page, which shows "Abrir" when the app is installed, or to
    the website.
  - Computers: the website in a new tab.

  None of these apps documents links to an inner section (e.g. Servicios), so
  the app opens on its home screen.
*/

const APPS = {
  mercadopago: {
    label: "Mercado Pago",
    color: "#00B1EA",
    androidPackage: "com.mercadopago.wallet",
    iosScheme: "mercadopago://",
    iosStore: "https://apps.apple.com/uy/app/id925436649",
    web: "https://www.mercadopago.com.uy/",
  },
  pagosSantander: {
    label: "Pagos Santander",
    color: "#EC0000",
    androidPackage: "uy.com.banred.santander",
    // "APP Pagos" (Banco Santander Uruguay) on the App Store
    iosStore: "https://apps.apple.com/uy/app/id1135052532",
    web: "https://www.santander.com.uy/",
  },
  sucive: {
    // patente and traffic fines: website only
    label: "SUCIVE",
    color: "#007632",
    web: "https://www.sucive.gub.uy/",
  },
  appSantander: {
    label: "App Santander",
    color: "#EC0000",
    androidPackage: "uy.com.Santander",
    iosStore: "https://apps.apple.com/uy/app/id938240853",
    web: "https://www.santander.com.uy/",
  },
};

const normalize = (text) =>
  (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

// payment_method as written by the user -> app key, or null
const METHODS = {
  mercadopago: "mercadopago",
  appmercadopago: "mercadopago",
  apppagossantander: "pagosSantander",
  pagossantander: "pagosSantander",
  appsantander: "appSantander",
  santanderapp: "appSantander",
  sucive: "sucive",
  websucive: "sucive",
  paginasucive: "sucive",
  paginadesucive: "sucive",
};

// The options of the "Dónde lo pagás" dropdown that get a "Pagar" button
export const APP_METHODS = ["Mercado Pago", "App Pagos Santander", "App Santander", "SUCIVE"];

// The dropdown option for a saved payment_method ("MercadoPago" -> "Mercado Pago")
export const appMethodLabel = (paymentMethod) => {
  const key = METHODS[normalize(paymentMethod)];
  return key ? APP_METHODS.find((m) => METHODS[normalize(m)] === key) : null;
};

export const paymentApp = (paymentMethod) => {
  const key = METHODS[normalize(paymentMethod)];
  return key ? { key, ...APPS[key] } : null;
};

const isAndroid = () => /Android/i.test(navigator.userAgent);
const isIOS = () =>
  /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const isPhone = () => isAndroid() || isIOS();

// href for the <a>: an intent on Android, the website elsewhere
export const appHref = (app) => {
  if (isAndroid() && app.androidPackage) {
    return `intent://#Intent;package=${app.androidPackage};S.browser_fallback_url=${encodeURIComponent(app.web)};end`;
  }
  return app.web;
};

// onClick: on iOS try the app first; elsewhere let the link work
export const openApp = (app, event) => {
  if (!isIOS() || (!app.iosScheme && !app.iosStore)) return;
  event.preventDefault();
  const fallback = app.iosStore || app.web;
  if (!app.iosScheme) {
    // App Store page: shows "Abrir" when the app is installed
    window.location.href = fallback;
    return;
  }
  // If the app opened, Safari loses focus or hides the page (and pauses the
  // timer): any of those cancels the App Store fallback. A timer that fires
  // late also means we were in the background, so it doesn't redirect either.
  const started = Date.now();
  let left = false;
  const cancel = () => {
    left = true;
    clearTimeout(timer);
  };
  const events = ["blur", "pagehide", "visibilitychange"];
  const cleanup = () => events.forEach((e) => window.removeEventListener(e, onLeave, true));
  const onLeave = (e) => {
    if (e.type !== "visibilitychange" || document.hidden) cancel();
  };
  events.forEach((e) => window.addEventListener(e, onLeave, true));
  document.addEventListener("visibilitychange", onLeave, { once: true });
  const timer = setTimeout(() => {
    cleanup();
    if (!left && !document.hidden && Date.now() - started < 2500) window.location.href = fallback;
  }, 1500);
  setTimeout(cleanup, 5000);
  window.location.href = app.iosScheme;
};
