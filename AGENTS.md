# AGENTS.md - Finview Frontend

## Project Overview

React + Vite + Tailwind CSS frontend for Finview expense tracking app. Communicates with the backend API.

## Relationship with Backend

- **API Base**: Configured via `VITE_API_BASE_URL` environment variable
- **Backend Repo**: Separate repo (`finview-backend`)

## Commands

```bash
# Development
cp .env.development .env
npm run dev

# Build for production
npm run build
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_BASE_URL` | Backend API URL (e.g., `http://localhost:8000/api/v1`) | Yes |
| `VITE_GOOGLE_CLIENT_ID` | Same OAuth client ID as the backend `GOOGLE_CLIENT_ID`; shows "Continuar con Google" on login and register. In production it comes from the repository variable of the same name in the deploy workflow | No |
| `VITE_CONTACT_EMAIL` | Contact email shown on the privacy page (`/privacy`); without it the contact box is hidden. In production it comes from the repository variable of the same name | No |

### Environment Files

- `.env.default` - Template with all variables (committed to repo)
- `.env.development` - Local development values (gitignored)
- `.env.production` - Production template with empty values (committed to repo)

**Setup for development:**
```bash
cp .env.development .env
```

## Project Structure

```
src/
├── App.jsx           # Main app with routes
├── main.jsx          # Entry point
├── api/              # API client functions
│   ├── client.js     # Axios instance
│   ├── purchase.js   # Purchase module API calls
│   └── ...
├── pages/            # Page components
│   ├── purchase/     # Purchase module pages
│   │   ├── PurchaseDashboardPage.jsx
│   │   ├── PurchaseCartPage.jsx
│   │   ├── PurchaseListsPage.jsx
│   │   ├── PurchaseListDetailPage.jsx
│   │   ├── PurchaseCategoriesPage.jsx
│   │   └── PurchaseStatsPage.jsx
│   └── ...
├── components/       # Reusable components
├── store/           # State management (if any)
└── utils/           # Utility functions
```

## Pagos (gastos fijos)

Replaces the "Pagos Manuales" Google Sheet. Backend: `/fixed-expenses` and `/payments` (`src/api/fixedExpenses.js`).

| Page | Route | Description |
|------|-------|-------------|
| Pagos | `/payments` | One month (arrows to change it; by default the API picks the current month, or the next once the current has nothing pending): highlighted card with what's left to pay, paid vs total, next date to pay and next due date; pending by payment method (desktop); the list with "Por pagar" and "Pagados". The round check marks as paid: a fixed amount in one tap, a variable one opens `PayModal` (amount, date, where, receipt; if a fixed amount changed, "usar este importe de ahora en adelante"). Row menu: pay with details, edit this month (`EditMonthModal`), skip this month, unpay |
| Mis gastos fijos | `/payments/fixed` | The user's fixed expenses grouped (gastos, pagos de tarjeta, pausados); a row opens `FixedExpenseModal` to edit, pause/reactivate or delete. `?edit=<id>` opens one |

Words in the UI: "gasto fijo" (never "ítem"), "Pagar" = the date the user plans to pay it, "Vence" = the bill's due date, and the month is the one the payment covers (January's rent may be paid on 30/12). "Dónde lo pagás" is a dropdown (`MethodInput`): the four apps below, the other methods the user already used, and "Otro…" for free text. Pending rows whose payment method is Mercado Pago, App Pagos Santander, App Santander or SUCIVE get a button with that logo (Mercado Pago mark from Simple Icons, Santander flame and the "S" of SUCIVE's logo in `components/payments/logos/`, shown as a round mark inside a neutral "Pagar ↗" button; on phones it goes under the amount) that opens it (`paymentApps.js`: Android intent with the app's package and the website as fallback, iPhone scheme / App Store page, website on computers; Mercado Pago opens on its bill payments with the undocumented `mercadopago://bill-payments/` route its own home screen uses; the Santander apps open on their home screen). Components in `src/components/payments/` (`paymentUtils.js` has money, dates, periods `AAAA-MM` and amount parsing that accepts `20.600` and `1.764,36`).

## Purchase Module (Módulo de Compras)

UI layer for the purchase module. Corresponds to backend's `purchase_` endpoints.

### Pages

| Page | Route | Description |
|------|-------|-------------|
| Dashboard | `/purchase` | Overview with quick actions, and a "Historial de Carritos" section listing completed carts (each links to its detail) |
| Cart | `/purchase/cart/:id` | Cart details — editable while active; read-only once completed |
| Lists | `/purchase/lists` | All shopping lists |
| List Detail | `/purchase/lists/:id` | Items in a list |
| Categories | `/purchase/categories` | Manage categories |
| Stats | `/purchase/stats` | Statistics and charts |
| Analysis | `/purchase/analysis` | Spending by category, price changes, inflation and cheapest stores (`GET /purchase/analytics`), with the "Preguntale a tus compras" box on top (`components/purchase/PurchaseAskCard.jsx`, `GET/POST /purchase/ask`) |

### Business Logic (shared with Backend)

1. **Shopping Cart**: Only 1 active cart at a time per user
2. **Shopping Lists**: User can have N lists for pre-shopping planning
3. **Categories**: Independent from expense categories
4. **New Flow**: Click checkbox on list item → modal asks for price/quantity → adds to cart → marks as checked

## API Client

All API calls go through `src/api/client.js` using Axios. API functions are in separate files (e.g., `purchase.js`).

```javascript
// Example API call
import { getActiveCart } from "../api/purchase";
```

## Styling

- **Framework**: Tailwind CSS
- **Theme**: Dark and light. Write the dark design (slate-950 page, slate-900 cards, slate-800 borders, slate-50/400 text, indigo accent); light mode is derived from it. When `<html>` has the `light` class, `src/styles.css` swaps the palette variables (slate-950 becomes the light page, slate-50 the dark text, accents and status colors a darker shade for WCAG AA).
  - Use `text-slate-50` for regular text and hover states, not `text-white`: `text-white` stays white in both themes, so keep it for colored buttons and badges (`bg-indigo-500 text-white`). Same for rings and borders (`ring-slate-50`, not `ring-white`).
  - For a light-only tweak use the `light:` variant (e.g. `light:bg-black/30`).
  - The user picks Claro / Oscuro / Sistema with `components/common/ThemeToggle.jsx` (desktop header, phone menu, and the login, register and public pages). The choice is saved per device in `localStorage` (`finview-theme`) by `store/themeStore.js`; "Sistema" follows `prefers-color-scheme`. An inline script in `index.html` applies it before the first paint so the page doesn't flash.
- **Look (restyling, Dec 2026)**: Plus Jakarta Sans (`@fontsource-variable/plus-jakarta-sans`), rounded cards (`rounded-2xl border border-slate-800 bg-slate-900`), pill-shaped toggles and buttons, and a neutral palette with a slight indigo tint (the slate scale is redefined in `src/styles.css`). The indigo-to-violet gradient (`bg-hero`) is only for the one highlighted card of a page (e.g. "Gastaste este mes" on the dashboard); charts use gray (`muted` from `useChartTheme()`) and highlight only what matters. `AppHeader` shows the main sections as pills on desktop and a bottom tab bar on phones (with a round "+" to upload and "Más" for the rest); links a page passes that aren't main sections show as a second row of pills.
- **Colors**: 
  - Primary: Indigo (`indigo-500`)
  - Success: Emerald (`emerald-500/600`)
  - Error: Red (`red-400`)
  - Text: Slate (`slate-50`, `slate-400`)

## Adding New Pages

1. Create component in `src/pages/`
2. Add route in `App.jsx`:
   ```jsx
   <Route path="/new-page" element={<NewPage />} />
   ```
3. Add navigation link in dashboard or other pages

## Adding API Endpoints

1. Add function in appropriate `src/api/*.js` file:
   ```javascript
   export const newEndpoint = async () => {
     const { data } = await api.get("/endpoint");
     return data;
   };
   ```

## State Management

- Local state with `useState` and `useEffect`
- React Router for navigation

## Charts

Using `recharts` library. See `PurchaseStatsPage.jsx` for examples.

Recharts takes colors as props, so they don't follow the Tailwind palette swap: take them from `useChartTheme()` (`src/theme/chartTheme.js`), which gives `grid`, `axis`, `tooltip` and friends for the current theme, and `color(hex)` to show a series or category color one shade darker in light mode.

## Offline / hybrid mode (purchase module)

Meant for the supermarket, where mobile data is unreliable:

- `public/sw.js` (service worker, registered in production from `main.jsx`) keeps `index.html` and the hashed `/assets/*` on the phone, so the app opens without signal. It never touches API calls.
- `src/offline/outbox.js`: queue of writes in localStorage (`finview.outbox`), sent in order with backoff when there's a connection (`online` event, app back in foreground, timer). Each write reuses its own `Idempotency-Key`; 400/404/409/422 drop the write (a `DELETE` that gets 404 counts as done), anything else keeps it. The queue is kept across logouts.
- `src/offline/purchaseOffline.js`: cached server data (`finview.cart.<id>`, `finview.list.<id>`, dashboard, categories) and helpers that lay queued writes over it (`applyCartOps`, `applyListOps`). Cart adds send a client-generated item `id`, which the backend uses to avoid duplicates even after a restart.
- Queued today: add/edit/delete cart items (cart page) and "check list item + add to cart" (list detail page). Everything else (creating carts or lists, categories, finishing a cart) still needs a connection; finishing a cart first sends the queue and refuses while anything is left.
- `SyncBanner` shows pending changes, connection errors and when saved data is being shown.

## Notes

- All monetary values displayed in UYU (Uruguayan Pesos)
- Dates formatted in `es-UY` locale
- Forms use controlled components
- Error handling with `try/catch`. Never use `window.confirm` / `alert` / `prompt`: use the hooks from `components/common/Dialogs.jsx` (`<DialogProvider>` is mounted in `main.jsx`). `useConfirm()` opens an app-styled modal and resolves `true`/`false` (`{ title, message, confirmLabel, danger }`; `danger` makes the button red and focuses Cancelar), `useAlert()` is the same modal with one button for results worth reading, and `useToast()` (`toast.error(...)`, `.success`, `.info`) shows a short message that closes itself, for errors
