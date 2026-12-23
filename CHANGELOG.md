# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres
to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- New Pagos section (replaces the "Pagos Manuales" Google Sheet): each month's payments from your gastos fijos, with the date you plan to pay each one, its due date, a check to mark it paid (one tap for fixed amounts, a modal for variable ones, "usar este importe de ahora en adelante" when a fixed amount changes), what's left to pay and where. Mis gastos fijos (`/payments/fixed`) to create, edit, pause or delete them: fixed or variable amount, every month / every 2 or 3 months / yearly / specific months / installments / once, pay the month before, "último día del mes" for the pay and due days, auto debit, where you pay it (a dropdown with the apps that get a pay button, the methods you already used and "Otro…") and an encrypted reference. Pending payments made through Mercado Pago, App Pagos Santander, App Santander or SUCIVE get a "Pagar" button with that logo that opens that app on the phone (Android: the installed app, else the website; iPhone: Mercado Pago's app, the App Store page of App Santander and App Pagos Santander) or the website on a computer. Needs [finview-backend#105](https://github.com/joaquin-p-olivera/finview-backend/pull/105). ([#136](https://github.com/joaquin-p-olivera/finview-frontend/pull/136))

## [1.17.0] - 18 Dec 2026

### Added

- A 404 page for addresses that don't exist, instead of an empty dark screen: the logo's magnifying glass, the address that was asked for and a way out (the dashboard or back when logged in, the home or the login when not), in both themes and on phones. ([#131](https://github.com/joaquin-p-olivera/finview-frontend/pull/131))

### Changed

- Cart items show the quantity as a small outlined pill (`x1`, `x3`), followed by the unit price (`$ 00,00 c/u`) only when you buy more than one; the item total stays on the right. The cart example on the home page matches. ([#132](https://github.com/joaquin-p-olivera/finview-frontend/pull/132))
- New look, sixth and last part: Importar por mail. Your address on the highlighted card with a Copiar button and the link to change it; the latest mails on the left with an icon, period and status per row, and a "Guardar contraseña →" link when one failed because of a PDF password; beside them "Cómo usarla" in three short steps, the PDF passwords with a key per bank, and the notice email as a switch (the result shows as a short notice instead of a modal). The Gmail confirmation card stays. ([#133](https://github.com/joaquin-p-olivera/finview-frontend/pull/133))
- The privacy and profile pages moved to English paths like the rest of the app: `/privacy` and `/profile`. The old `/privacidad` and `/perfil` redirect to them, so saved links and the privacy policy link of the Google sign-in consent screen keep working. ([#130](https://github.com/joaquin-p-olivera/finview-frontend/pull/130))
- New look, fifth part: Categorías. A warning with the transactions still without a category and a link to them; the add form with the color right below; each category with its number of transactions and what you spent in the latest month with spend, as a gray bar, biggest first; name and color editable in the same row (before, categories could only be deleted); tapping a category opens its transactions. Transacciones accepts `?categoria=<id>` or `?categoria=sin` to open filtered. Needs [finview-backend#102](https://github.com/joaquin-p-olivera/finview-backend/pull/102). ([#129](https://github.com/joaquin-p-olivera/finview-frontend/pull/129))
- New look, fourth part: the Compras sub-pages. Listas as cards with the first items and how many are already in the cart; a list grouped by product category with a highlighted progress card and big circles to tick at the store; Productos with counters (uncategorized with "Categorizar con IA", to review), filters by category, and a table with last price and where it sits in the range paid; Supermercados and the product categories on one page (`/purchase/categories` now opens it at `#categorias`), with carts or products per row and category colors editable; and "Totales del súper" with the total on the highlighted card, the change against the previous period, months in gray with the latest highlighted, stores as bars and the carts list. Also Privacidad: the three main promises on the highlighted card, the sections with icons and an index beside them on desktop, and the same public header as Ayuda when logged out. Needs [finview-backend#99](https://github.com/joaquin-p-olivera/finview-backend/pull/99). ([#126](https://github.com/joaquin-p-olivera/finview-frontend/pull/126))
- Confirmations and error messages no longer use the browser's own dialogs: deleting or discarding something asks in a modal with the app's look (red button for destructive actions, Escape or a click outside cancels, works in light and dark and on phones), and errors show as a short notice that closes itself. Covers transactions, categories, statement review, login, register, bank passwords, the import address and the cart; the remaining Compras pages follow after their redesign. ([#127](https://github.com/joaquin-p-olivera/finview-frontend/pull/127))
- The Compras pages (lists, products, supermarkets and categories) use the same modals and notices instead of the browser's dialogs, so the app no longer uses them anywhere. Results such as grouping the history or categorizing with AI show in a modal. ([#128](https://github.com/joaquin-p-olivera/finview-frontend/pull/128))

## [1.16.0] - 10 Dec 2026

### Added

- "Mi perfil" in the account menu (and in "Más" on phones) to set or change your first and last name. Accounts that sign in with Google get the name Google gives. The home greeting uses the first name, and the username when there is none; the account menu shows the full name and its initials. The privacy policy now says the name is saved. Needs the backend with names ([finview-backend#96](https://github.com/joaquin-p-olivera/finview-backend/pull/96)). ([#120](https://github.com/joaquin-p-olivera/finview-frontend/pull/120))

### Changed

- The theme button no longer opens a menu: each press moves to the next theme, Claro → Oscuro → Sistema, and its icon shows the chosen one (sun, moon or monitor). The new theme grows as a circle from the button (a color fade in browsers without View Transitions, nothing with reduced motion) and the icon spins in. Its label says the current theme and the next one. The phone "Más" menu keeps the three options side by side. ([#123](https://github.com/joaquin-p-olivera/finview-frontend/pull/123))
- New look, third part: Transacciones with spent, refunds and uncategorized totals for the current filters, bank and category filters, page numbers and the category editable in each row (spend now shows plain and refunds as + in green); Reportes with a donut showing the total and the change against the previous statement, and Pesos / Dólares tabs; Evolución with two views to pick from, "Una categoría" (curve with average, key numbers and a heatmap table) and "Todas las categorías" (a card with a mini chart per category); Compras with the active cart as the highlighted card and shortcuts; Ayuda rewritten as "Cómo funciona Finview", a step by step with small previews of each screen, Tarjeta / Súper tabs and the tips as cards; Revisar parseo with the totals on top, "Todos / Sin categoría / Editados" tabs, rows that read as text and open their fields with the pencil, the category as a pill, buttons with likely categories on the rows without one, the PDF beside the list (behind a "PDF" button on phones) and the confirm button always at hand; and the welcome after signing up, with a greeting on the gradient panel, 10 suggested categories (7 picked) plus your own, and "¿Por dónde arrancás?" to save them and go straight to uploading the PDF, the import by mail or the supermarket. Needs [finview-backend#98](https://github.com/joaquin-p-olivera/finview-backend/pull/98). ([#122](https://github.com/joaquin-p-olivera/finview-frontend/pull/122))
- The "productos sin categoría" notice in Productos says "La IA puede categorizarlos" instead of naming Claude. Together with [finview-backend#97](https://github.com/joaquin-p-olivera/finview-backend/pull/97), the app no longer names the AI provider outside the privacy policy. ([#121](https://github.com/joaquin-p-olivera/finview-frontend/pull/121))
- New look, second part: login and register with a gradient panel next to the form (a band on top on phones); "Subir estado" with the header, a drop area and the file name and size once picked; the cart with category chips in their color, quantity × price on each product, and the total as the highlighted card (on phones it stays at the bottom with "Finalizar"); Análisis with the header and its Compras sections, pill period picker and the period total highlighted. Cards and main buttons across the app get the new rounded look. The landing page is redesigned: hero with a sample of the new home next to the headline "Tus gastos, claros y en orden.", three numbered steps, a "Qué te muestra" grid with small examples, a closing call to action and a footer; the help page uses the same headline. The home's highlighted card shows the latest month with spending (statements arrive after the month closes, so the calendar month was often $ 0) and its daily spending line. ([#119](https://github.com/joaquin-p-olivera/finview-frontend/pull/119))
- New look, first part: Plus Jakarta Sans, rounder cards and a calmer palette in both themes. The header shows the main sections as pills, with "Subir estado", the theme picker and an account menu; on phones, a bottom bar with Inicio, Movimientos, a "+" to upload a statement, Compras and "Más". The dashboard is redesigned: a highlighted card with this month's spending, the change against last month and the last 30 days, spending by category as a list with bars, the last 6 months with the current one highlighted, where you spend the most, and spending by bank. ([#118](https://github.com/joaquin-p-olivera/finview-frontend/pull/118))

## [1.15.0] - 9 Dec 2026

### Added

- Light mode, next to the existing dark one: a Claro / Oscuro / Sistema picker in the header (and in the phone menu, login, register and public pages), "Sistema" by default following the device, remembered per device. Charts switch to light grid, axes and tooltips and a darker shade of each color so they stay readable on white. ([#115](https://github.com/joaquin-p-olivera/finview-frontend/pull/115))

## [1.14.0] - 8 Dec 2026

### Changed

- Bumped `react-router-dom` from 7.18.5 to 7.18.7. ([#112](https://github.com/joaquin-p-olivera/finview-frontend/pull/112))
- Bumped `vite` from 8.3.5 to 8.4.0 (it also brings `postcss` from 8.5.32 to 8.5.34 in the lockfile, so Dependabot's `postcss` PR #107 was closed as no longer needed). ([#111](https://github.com/joaquin-p-olivera/finview-frontend/pull/111))
- Bumped `@vitejs/plugin-react` from 6.1.2 to 6.3.1. ([#110](https://github.com/joaquin-p-olivera/finview-frontend/pull/110))
- Bumped `axios` from 1.21.0 to 1.21.1. ([#109](https://github.com/joaquin-p-olivera/finview-frontend/pull/109))
- Bumped `tailwindcss` from 4.3.3 to 4.3.5. ([#108](https://github.com/joaquin-p-olivera/finview-frontend/pull/108))
- Bumped `recharts` from 3.10.1 to 3.11.3. ([#106](https://github.com/joaquin-p-olivera/finview-frontend/pull/106))
- Bumped `react-hook-form` from 7.91.0 to 7.92.0. ([#105](https://github.com/joaquin-p-olivera/finview-frontend/pull/105))
- Bumped `@hookform/resolvers` from 7.0.0 to 7.0.12. ([#104](https://github.com/joaquin-p-olivera/finview-frontend/pull/104))
- Bumped `@tailwindcss/postcss` from 4.3.3 to 4.3.5. ([#103](https://github.com/joaquin-p-olivera/finview-frontend/pull/103))

## [1.13.0] - 3 Nov 2026

### Changed

- Bumped `react` and `react-dom` from 19.3.0 to 19.3.1, together (Dependabot's `react`-only PR #94 would have left them on different versions, which React rejects with a blank page, so it was closed once `react-dom` brought both). ([#99](https://github.com/joaquin-p-olivera/finview-frontend/pull/99))
- Bumped `react-router-dom` from 7.18.4 to 7.18.5. ([#91](https://github.com/joaquin-p-olivera/finview-frontend/pull/91))
- Bumped `@vitejs/plugin-react` from 6.1.1 to 6.1.2. ([#92](https://github.com/joaquin-p-olivera/finview-frontend/pull/92))
- Bumped `axios` from 1.20.0 to 1.21.0. ([#93](https://github.com/joaquin-p-olivera/finview-frontend/pull/93))
- Bumped `vite` from 8.3.1 to 8.3.5. ([#95](https://github.com/joaquin-p-olivera/finview-frontend/pull/95))
- Bumped `zustand` from 5.0.15 to 5.0.16. ([#96](https://github.com/joaquin-p-olivera/finview-frontend/pull/96))
- Bumped `react-hook-form` from 7.89.0 to 7.91.0. ([#97](https://github.com/joaquin-p-olivera/finview-frontend/pull/97))
- Bumped `@hookform/resolvers` from 5.9.1 to 7.0.0 (the major versions only break the Effect and TypeBox resolvers; Finview uses the zod one). ([#98](https://github.com/joaquin-p-olivera/finview-frontend/pull/98))
- Bumped `zod` from 4.6.5 to 4.6.7. ([#100](https://github.com/joaquin-p-olivera/finview-frontend/pull/100))

## [1.12.0] - 25 Oct 2026

### Changed

- Help page "Truquitos": removed the "Continuar con Google" tip and added two new ones (saving a bank's PDF password in Importar por mail, asking your purchases in Análisis). ([#88](https://github.com/joaquin-p-olivera/finview-frontend/pull/88))

## [1.11.0] - 17 Oct 2026

### Added

- "Preguntale a tus compras" on the purchase analysis page (`/purchase/analysis`): type a question in plain language (or tap one of the examples) and get an answer from your completed carts with a short text and, when it helps, a table. Shows how many questions are left today and, under "Preguntas anteriores", the earlier ones (the last 10 in total) behind a Mostrar / Ocultar button that remembers its state; hidden when the backend has no Claude key. Needs the backend with `GET/POST /api/v1/purchase/ask` ([finview-backend#71](https://github.com/joaquin-p-olivera/finview-backend/pull/71)). ([#85](https://github.com/joaquin-p-olivera/finview-frontend/pull/85))
- "Continuar con Google" on the login and register pages (Google Identity Services, loaded only there): signs in, links an existing account with the same Gmail, or creates the account and goes to the onboarding. Shown only when `VITE_GOOGLE_CLIENT_ID` is set (repository variable read by the deploy workflow); needs the backend `POST /api/v1/auth/google`. ([#82](https://github.com/joaquin-p-olivera/finview-frontend/pull/82))
- Privacy page at `/privacidad` (public, linked from the landing, help and login pages, the mobile menu, and a consent line on the register page): what Finview stores and what it doesn't (statement PDFs and forwarded emails are discarded), who data is shared with (Anthropic, Google, Render, Netlify, Resend) and how to ask for an account to be deleted (contact email from `VITE_CONTACT_EMAIL`, a repository variable read by the deploy workflow). It is the privacy policy link of the Google sign-in consent screen. ([#83](https://github.com/joaquin-p-olivera/finview-frontend/pull/83))

### Changed

- Cart: leaving the price empty when adding a product you already bought uses its last price (the "Último: …" shown as placeholder). Without a last price the price is still required. ([#84](https://github.com/joaquin-p-olivera/finview-frontend/pull/84))

## [1.10.0] - 11 Oct 2026

### Added

- "Evolución" page (`/evolution`, linked from the header and the help): spend per category month by month as a smooth line with dots, one category at a time (pick it from the chips or by clicking its row; the biggest one is shown first), plus a category-by-month table with totals, for the last 3, 6 or 12 months, in pesos or dollars, for all banks or one bank. Needs the backend with `GET /api/v1/stats/category-trends` ([finview-backend#63](https://github.com/joaquin-p-olivera/finview-backend/pull/63)). ([#78](https://github.com/joaquin-p-olivera/finview-frontend/pull/78))
- "Revisar parseo": totals per currency (pesos and dollars) above the table, one card each with the number of transactions. They follow what you edit or delete in the table before confirming. ([#77](https://github.com/joaquin-p-olivera/finview-frontend/pull/77))
- Importar por mail: eye button in the password field of "PDFs con contraseña" to show or hide what you type. ([#75](https://github.com/joaquin-p-olivera/finview-frontend/pull/75))
- Importar por mail: closing text that says whether you get an email when a statement arrives (on by default) and a link to turn it on or off, with a modal that confirms the change or shows the error. Needs the backend with `PUT /api/v1/email-import/notifications`. ([#74](https://github.com/joaquin-p-olivera/finview-frontend/pull/74))
- Importar por mail: section "PDFs con contraseña" to save, replace and delete the password of each bank's protected statements (Santander uses the holder's ID number), so they can be imported by email. Passwords are sent to the backend, which stores them encrypted, and are never shown again. ([#74](https://github.com/joaquin-p-olivera/finview-frontend/pull/73))

### Changed

- "Revisar parseo": the "Tarjeta" datum is gone from the header, since most statements don't carry it. When there is no PDF to show (statements that arrive by email, or after reloading the page) the table uses the full width and "Finview no guarda el PDF…" becomes a small notice above it instead of an empty panel; with a PDF uploaded from the device it still shows beside the table. ([#77](https://github.com/joaquin-p-olivera/finview-frontend/pull/77))

### Fixed

- Importar por mail: the browser no longer fills the bank name and password fields of "PDFs con contraseña" with your Finview login (the password field is marked `new-password`, which Chrome and Safari respect, unlike `off`). ([#75](https://github.com/joaquin-p-olivera/finview-frontend/pull/75))

## [1.9.1] - 10 Oct 2026

### Fixed

- "Subir estado" highlights importing by email: below the upload box, a card with an icon, a short explanation and an "Importar por mail" button replaces the small text link. The "Importar por mail" page now says the inbox is checked every 10 minutes instead of every hour. ([#70](https://github.com/joaquin-p-olivera/finview-frontend/pull/70))

## [1.9.0] - 10 Oct 2026

### Added

- "Importar por mail" page (`/email-import`, linked from the upload page and the help): shows the user's Finview forwarding address with a copy button, Gmail's forwarding confirmation code and link when it arrives, how to set up a Gmail filter, and the latest forwarded statements with their state (to review, confirmed, already imported, or the error, like a password-protected PDF) and a "Revisar" button. The address can be changed. The dashboard shows a notice when a statement is waiting for review. Needs the backend from [finview-backend#51](https://github.com/joaquin-p-olivera/finview-backend/pull/51). ([#67](https://github.com/joaquin-p-olivera/finview-frontend/pull/67))

### Changed

- Uploading a statement: optional "Contraseña del PDF" field for protected PDFs (like Santander's), the API's error message is shown (wrong password, already uploaded, same bank and period already confirmed) and the parse can take up to 5 minutes. In the review screen each transaction comes with the AI category already selected, and the PDF preview shows the uploaded file from the browser, since Finview no longer stores it. Needs the backend from [finview-backend#49](https://github.com/joaquin-p-olivera/finview-backend/pull/49). ([#64](https://github.com/joaquin-p-olivera/finview-frontend/pull/64))
- Purchase analysis page (`/purchase/analysis`) now opens with the last 3 months selected instead of 12. ([#65](https://github.com/joaquin-p-olivera/finview-frontend/pull/65))

## [1.8.0] - 5 Oct 2026

### Added

- Landing page: opening Finview without being logged in shows what it is ("Tu plata, bajo la lupa"), how card statements and supermarket carts work, and buttons to create an account or log in, instead of going straight to the login form. The login page's "¿Qué es Finview?" link points to it. ([#60](https://github.com/joaquin-p-olivera/finview-frontend/pull/60))

## [1.7.0] - 5 Oct 2026

### Added

- "Ayuda" page (`/help`, linked from the shared header, also in the phone menu, and from the login page): a short, illustrated intro to Finview with the three steps for card statements, the three steps for supermarket carts, what Finview shows over time, how the cart works without signal and a few tips. ([#57](https://github.com/joaquin-p-olivera/finview-frontend/pull/57))

## [1.6.0] - 4 Oct 2026

### Added

- "Análisis" page for purchases (replaces the "Stats" link in the purchase header; the old per-cart totals stay linked from it): spend per category month by month and cart by cart, what went up and down in price since the last purchase, each product's price history by supermarket, your own supermarket inflation (same products compared month to month), where the money goes by product, and which supermarket is cheapest for products bought in more than one. Period of 3, 6 or 12 months, or everything. Needs finview-backend#45. ([#54](https://github.com/joaquin-p-olivera/finview-frontend/pull/54))
- "Categorizar con IA" on the Productos page: Claude categorizes every product without a category, using your categories or creating new ones, and the result says how many were categorized and which categories are new. Categories chosen by the AI show an "IA" tag (on products and on the categories page). Claude's suggestions appear on each product to confirm or dismiss: "¿es el mismo producto que X?" (Unir / No) and short notes, such as two very different prices. Needs finview-backend#44. ([#53](https://github.com/joaquin-p-olivera/finview-frontend/pull/53))
- Purchase products: a new "Productos" page (linked from the purchase dashboard) lists everything bought, grouped by product and category, with times bought, last price and store, and price range. Setting a product's category applies it to all of its purchases; two products that are the same can be merged, and the history from before products existed is grouped with one button. While adding to the cart, the product field suggests products already bought (also offline, from the saved list) with their category and last price. Needs finview-backend#43. ([#52](https://github.com/joaquin-p-olivera/finview-frontend/pull/52))
- MIT license (`LICENSE`). ([#51](https://github.com/joaquin-p-olivera/finview-frontend/pull/51))
- Finview has a logo: the browser tab and the phone home screen show a magnifying glass over a rising line, and the header shows that icon next to "Finview" instead of plain text. ([#50](https://github.com/joaquin-p-olivera/finview-frontend/pull/50))

## [1.5.0] - 3 Oct 2026

### Added

- Reportes page (`/reports`, linked from the dashboard header): pick a confirmed statement and see, for UYU and USD separately, the statement total, a category pie and a table with each category's amount and share plus the other charges (insurance, interest, fees), the same numbers as the monthly Itaú report email. Needs the backend's statement report ([finview-backend#41](https://github.com/joaquin-p-olivera/finview-backend/pull/41)). ([#47](https://github.com/joaquin-p-olivera/finview-frontend/pull/47))

### Fixed

- The header no longer overflows on phones: "Finview", a one-line "Subir estado" button and a menu button fit the screen, and the menu holds the page links, the username and "Cerrar sesión". The color picker on Categorías no longer runs off the screen on phones: the form stacks and the colors wrap onto two rows. Desktop is unchanged. ([#45](https://github.com/joaquin-p-olivera/finview-frontend/pull/45))
- Editing a product in the cart no longer runs off the screen on phones: the name goes on its own line, then price and quantity, then "Guardar" and "Cancelar". Desktop is unchanged. ([#46](https://github.com/joaquin-p-olivera/finview-frontend/pull/46))
- The dashboard no longer adds dollars to pesos: a UYU / USD toggle switches every chart and total to one currency, and amounts are formatted in that currency. ([#47](https://github.com/joaquin-p-olivera/finview-frontend/pull/47))

## [1.4.0] - 3 Oct 2026

### Added

- Supermarkets for carts come from an editable list: starting a cart now means picking a store from the list (most used first) or choosing "+ Agregar nuevo…" to type one, which is added to the list, so every cart of the same store has the same name. A new Supermercados page (linked from the carts header) adds, renames and deletes stores; renaming one renames its carts too. Needs the backend's stores endpoints ([finview-backend#39](https://github.com/joaquin-p-olivera/finview-backend/pull/39)). ([#42](https://github.com/joaquin-p-olivera/finview-frontend/pull/42))

## [1.3.0] - 3 Oct 2026

### Added

- Offline/hybrid mode for shopping: the cart, lists and purchase dashboard open from a copy saved on the phone and refresh in the background, and adding, editing or removing cart products (and ticking a list item into the cart) is shown at once and queued on the phone, then sent automatically when there's a connection, without duplicates. A banner shows how many changes are still unsent. A service worker keeps the app itself on the phone so it opens without signal. Finishing a cart first sends the queue and waits for a connection if needed. Needs the backend's client-generated cart item ids ([finview-backend#35](https://github.com/joaquin-p-olivera/finview-backend/pull/35)). ([#39](https://github.com/joaquin-p-olivera/finview-frontend/pull/39))

### Changed

- The hint shown when a load or login takes longer than 5 seconds now reads "Está tardando más de lo normal..." instead of saying the server is waking up, since slow mobile connections cause it too. ([#38](https://github.com/joaquin-p-olivera/finview-frontend/pull/38))

## [1.2.0] - 30 Sep 2026

### Added

- The app wakes the API up as soon as it loads, and slow logins and full-screen loaders now say the server is waking up instead of showing a bare "Cargando...". ([#35](https://github.com/joaquin-p-olivera/finview-frontend/pull/35))

### Fixed

- API requests now time out instead of hanging and are retried automatically when they get no response or a gateway error; writes send an `Idempotency-Key` so a retried one (e.g. adding a product to a cart) isn't applied twice. Errors explain when the server didn't respond, a failed refresh after adding a cart item no longer leaves the cart page, and a failed `/auth/me` on app load no longer logs the user out unless the token is actually invalid (401). ([#35](https://github.com/joaquin-p-olivera/finview-frontend/pull/35))

## [1.1.1] - 30 Sep 2026

### Fixed

- The purchase stats page now shows an error message when the stats fail to load, instead of silently rendering zeros. ([#31](https://github.com/joaquin-p-olivera/finview-frontend/pull/31))

## [1.1.0] - 30 Sep 2026

### Changed

- The production deploy workflow (`Deploy to Netlify`, `.github/workflows/deploy.yml`) is now manual-only: it no longer runs on every push to `master` and is started by hand from the Actions tab (`workflow_dispatch`), as in trip-trace-api. ([#28](https://github.com/joaquin-p-olivera/finview-frontend/pull/28))
- Bumped `react` and `react-dom` from 18.3.1 to 19.3.0 (Dependabot had only bumped `react`, so `npm ci` failed with a peer-dependency conflict until `react-dom` was bumped in the same PR). ([#21](https://github.com/joaquin-p-olivera/finview-frontend/pull/21))
- Bumped `react-router-dom` from 6.30.3 to 7.18.4. ([#22](https://github.com/joaquin-p-olivera/finview-frontend/pull/22))
- Bumped `zod` from 3.25.76 to 4.6.5. ([#23](https://github.com/joaquin-p-olivera/finview-frontend/pull/23))
- Bumped `vite` from 6.4.1 to 8.3.1, together with `@vitejs/plugin-react` from 4.7.0 to 6.1.1 (plugin-react 4 doesn't support vite 8). ([#19](https://github.com/joaquin-p-olivera/finview-frontend/pull/19))
- Upgraded Tailwind CSS from 3.4.19 to 4.3.3 with the official upgrade tool: PostCSS now uses `@tailwindcss/postcss` (`autoprefixer` removed), `src/styles.css` imports `tailwindcss` and keeps v3's default border color, `tailwind.config.js` was removed, and renamed utilities were updated (`shadow-sm` → `shadow-xs`, `outline-none` → `outline-hidden`, `rounded` → `rounded-sm`). ([#25](https://github.com/joaquin-p-olivera/finview-frontend/pull/25))

## [1.0.0] - 30 Sep 2026

### Added

- CI: every PR to `develop` or `master` now runs `Frontend Checks / check` (`.github/workflows/checks.yml`) — `npm ci` plus `vite build` on Node 22, so a broken build or an out-of-sync lockfile fails the PR instead of the deploy. Also runnable by hand, and reused by the deploy workflow. ([#18](https://github.com/joaquin-p-olivera/finview-frontend/pull/18))
- Configured Dependabot (npm + github-actions), monthly, opening its PRs against `develop`. ([#18](https://github.com/joaquin-p-olivera/finview-frontend/pull/18))
- Added an automatic backport: when `master` gets something `develop` doesn't have (e.g. a hotfix merged straight to `master`), a PR bringing it back into `develop` is opened (`.github/workflows/backport-to-develop.yml`). ([#18](https://github.com/joaquin-p-olivera/finview-frontend/pull/18))

### Changed

- Production deploys to Netlify now go through GitHub Actions (`.github/workflows/deploy.yml`): every push to `master` runs the checks first and, only if they pass, builds that exact commit with the production `VITE_API_BASE_URL` and publishes `dist/` with `netlify-cli`. Netlify skips its own production build (`ignore` command in `netlify.toml`), but still builds deploy previews for PRs. It can also be run by hand (`workflow_dispatch`) to deploy any branch's current commit — deploying anything other than `master` requires confirming with `confirm_non_master: 'yes'`. Requires the `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` repo secrets and a `VITE_API_BASE_URL` repo variable (set up outside this repo, in GitHub's settings). ([#18](https://github.com/joaquin-p-olivera/finview-frontend/pull/18))

### Fixed

- Regenerated `package-lock.json`, which had been out of sync with `package.json` since the last dependency bump ([#17](https://github.com/joaquin-p-olivera/finview-frontend/pull/17)) — `npm ci` refused to install. `dist/` is now gitignored. ([#18](https://github.com/joaquin-p-olivera/finview-frontend/pull/18))
