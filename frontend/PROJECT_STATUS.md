# গ্যাস লাগবে (Gas Lagbe) — Frontend Project Status & Memory Bank

> **Last Updated:** 2026-12-14  
> **Brand:** গ্যাস লাগবে (Bangla-first LPG Gas Delivery PWA)  
> **Service Area:** চাঁপাইনবাবগঞ্জ (সদর, নিউ মার্কেট, কলেজ পাড়া, শিবগঞ্জ, গোমস্তাপুর ও আশেপাশে)

---

## 1. Tech Stack & Configuration
- **Framework:** React + Vite (`vite.config.js` with `@vitejs/plugin-react`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`, `@custom-variant dark`, `@layer components` in `src/index.css`)
- **Font:** `Hind Siliguri` (Google Fonts in `index.html`)
- **HTTP Client:** `axios` (`src/api/axios.js`)
- **Icons:** `lucide-react` + inline SVG for `Facebook`
- **PWA & Deploy:** `vite-plugin-pwa`, Vercel (`Root Directory: frontend`, `vercel.json` SPA rewrites)

---

## 2. Folder & File Structure (`frontend/`)
- `index.html` — `lang="bn"`, `Hind Siliguri` font, `/icon.svg` favicon, `/logo.jpg` `apple-touch-icon` & `og:image`
- `public/icon.svg` — PWA Home Screen & Favicon SVG icon
- `public/logo.jpg` — Brand logo used in Navbar, Footer, Hero Banner, and Checkout confirmation
- `vercel.json` — SPA rewrite rules for `/login`, `/register`, `/rider/login`, `/rider/register`
- `src/index.css` — Design system (`--color-brand: #ea580c`, `--color-brand-dark: #c2410c`, `--color-brand-soft: #fff7ed`, `--color-canvas: #f8fafc`), animations (`wiggle`, `slideDown`, `slideUp`), and reusable classes (`.app-container`, `.ui-card`, `.ui-card-interactive`, `.btn-primary`, `.btn-dark`, `.btn-outline`, `.ui-input`, `.ui-label`, `.badge-brand`, `.badge-success`, `.badge-danger`)
- `src/api/axios.js` — Base Axios instance
- `src/hooks/useDeliveryAreas.js` — Dynamic delivery areas hook (`GET /areas` with module-level cache + 10 Chapainawabganj fallback areas)
- `src/hooks/useClickOutside.js` — Reusable hook to close dropdowns on outside pointer click or `Escape` key
- `src/components/Navbar.jsx` — 2-tier sticky scroll-aware navbar:
  - Top bar: WhatsApp one-tap order + Cylinder/Regulator size guide (`২২ মিমি / ২০ মিমি গাইড`)
  - Main bar: `/logo.jpg`, dynamic area selector dropdown (`useDeliveryAreas` + `useClickOutside`), desktop nav links (`#cylinders`, `#safety-guide`), inline **অর্ডার ট্র্যাক** drawer, **জরুরি রিফিল**, **হটলাইন** (`tel:+8801518600216`), and interactive Account/Sign-in dropdown (`useClickOutside`)
- `src/components/CylinderCard.jsx` — Brand, Bengali weight badge, `৳` price (`refillPrice` vs `newPackagePrice`), stock badge, and order button
- `src/components/CheckoutModal.jsx` — Mobile bottom-sheet / desktop modal with COD order form, quantity stepper, `POST /orders` (with offline demo fallback), and confirmation view
- `src/components/Footer.jsx` — Dual-mode footer:
  - Desktop/bottom dark-slate footer with `#safety-guide` accordion, live operating-hours status badge, `support@gaslagbe.com`, `০১৫১৮-৬০০২১৬`, B2B inquiry form, Facebook link, and `/rider/login` portal link
  - Mobile fixed frosted-glass bottom dock (`md:hidden`) with `হোম`, `ট্র্যাক অর্ডার`, `সেফটি গাইড` modal, and `কল করুন`
- `src/components/AuthForm.jsx` — Reusable, parameterized auth form supporting:
  - Customer: `login` (`/login`) & `register` (`/register`) with interactive `User` SVG badge + interactive `"আপনি কি রাইডার? / রাইডার পোর্টালে নিয়ে যান"` card
  - Rider: `rider_login` (`/rider/login`) & `rider_register` (`/rider/register`) with interactive `Bike` SVG badge, `মোবাইল নম্বর`, `এনআইডি (NID) নম্বর` (optional, no label suffix), `ড্রাইভিং লাইসেন্স নম্বর (ঐচ্ছিক)`, optional `ডেলিভারি এলাকা (ঐচ্ছিক)` via `useDeliveryAreas`, and Admin Approval Pending confirmation state
- `src/pages/HomePage.jsx` — Hero promo banner, Refill vs New Package toggle, `GET /cylinders` catalog with skeleton loader & fallback data (`Bashundhara`, `Omera`, `Jamuna`), trust badges
- `src/pages/ProductDetailsPage.jsx` — Daraz-style cylinder details (`/cylinders/:id`) with auth-gated checkout, variant toggle, and Similar Products
- `src/pages/UserDashboard.jsx` — Customer dashboard (`/dashboard`) with 1-click reorder banner, active order tracker, order history, and saved address/valve preference (`22mm`/`20mm`)
- `src/pages/AdminDashboard.jsx` — Tabbed godown admin panel (`/admin`) with Orders (search, filter, manual order, rider assign, status update), Inventory & Pricing, Riders & Cash Ledger (unified table with `সবগুলো`/`অনুমোদিত`/`পেন্ডিং আবেদন`/`বাতিল` filters, search, rider approval/rejection, cash settle), and B2B Leads (all tabs default to max 3 items + Show More)
- `src/pages/RiderDashboard.jsx` — Interactive rider delivery & cash collection dashboard (`/rider`) with auto-scoped rider filter, status tabs, search, 30s auto-refresh, 4 KPI cards (cash, active, delivered, empty cylinders), progress stepper, Call/Maps actions, and COD + empty-cylinder delivery confirmation modal connected to `/orders` & `/orders/:id/status`
- `src/pages/TrackOrderPage.jsx` — Standalone order tracker (`/track`) connected to `/orders/track`
- `src/pages/LoginPage.jsx`, `RegisterPage.jsx`, `RiderLoginPage.jsx`, `RiderRegisterPage.jsx`
- `src/App.jsx` — Zero-dependency SPA router with `popstate` + global internal `<a>` click interception

---

## 3. Backend API Endpoints Expected (with Offline Fallbacks)
- `GET /cylinders`, `PATCH /cylinders/:id` — Cylinder catalog & admin stock/price updates
- `GET /orders`, `POST /orders`, `PATCH /orders/:id/status`, `GET /orders/track?phone=...` — Order listing, placement, status/rider updates, and tracking
- `GET /areas` — Dynamic delivery areas list
- `POST /b2b-inquiries`, `GET /b2b-inquiries`, `PATCH /b2b-inquiries/:id` — B2B lead submission & admin management
- `POST /auth/login`, `POST /auth/register`, `POST /auth/rider/login`, `POST /auth/rider/register`, `GET /auth/riders?status=all|pending|approved|rejected`, `PATCH /auth/riders/:id/approval` — Auth, rider listing & admin rider approval

---

## 4. Deployment & Next Steps
- **Completed:** Deployed to Vercel with `Root Directory: frontend` (auto-deploys on `git push` to `master`) and connected live backend API (`VITE_API_BASE_URL`). Customer (`/dashboard`), Rider (`/rider`), Admin (`/admin`), and Track (`/track`) pages are connected to backend APIs with `demoStore.js` offline fallbacks.
  - **1-Tap GPS & Map:** `CheckoutModal.jsx` supports 1-tap browser GPS auto-fill (`latitude`, `longitude`) with `RiderDashboard.jsx` opening direct Google Maps navigation (`MapPickerModal.jsx` Leaflet pin picker is preserved and commented out for optional future use).
  - **Rider Cash Settlement:** `AdminDashboard.jsx` `"ক্যাশ বুঝে নিলাম (Settle Cash)"` is now connected to `POST /api/orders/ledger/:riderId/settle` and `RiderDashboard.jsx` shows unsettled cash in hand.

---

## 5. Key Conventions & Gotchas (Quick Recall)
- **Install command:** Always use `npm install --legacy-peer-deps` (resolves `@vitejs/plugin-react` vs `workbox-build` `@babel/core` peer conflict).
- **Icons:** `lucide-react` v1.x does not export brand icons (use inline SVG for `Facebook`).
- **Language:** All customer-facing UI is in Bengali (except brand names `Bashundhara`, `Omera`, `Jamuna`, `bKash`, `Nagad`, and `৳`).
- **Build preference:** Skip running `npm run build` on minor edits unless requested.
