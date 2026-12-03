# গ্যাস লাগবে (Gas Lagbe) — Frontend Project Status & Memory Bank
## Read ../.agent/rules/memory.md first.

> **Last Updated:** 2026-12-03  
> **Brand:** গ্যাস লাগবে (Bangla-first LPG Gas Delivery PWA)  
> **Service Area:** চাঁপাইনবাবগঞ্জ (Chapainawabganj)

---

## 1. Tech Stack & Configuration
- **Framework:** React + Vite (`vite.config.js` with `@vitejs/plugin-react`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`, `@theme` & `@layer components` in `src/index.css`)
- **Font:** `Hind Siliguri` (loaded via Google Fonts in `index.html`)
- **HTTP Client:** `axios` (`src/api/axios.js`, `baseURL`: `import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'`)
- **Icons:** `lucide-react` + inline SVG where needed (note: `lucide-react` v1.x removed brand icons like `Facebook`)
- **PWA:** `vite-plugin-pwa` (`manifest.name` & `short_name`: `গ্যাস লাগবে`, icons: `/icon.svg`, `/logo.jpg`)
- **Deployment:** Vercel (`vercel.json` configured with SPA rewrites to `/index.html`; use `npm install --legacy-peer-deps` if `ERESOLVE` occurs)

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
- `src/pages/LoginPage.jsx`, `RegisterPage.jsx`, `RiderLoginPage.jsx`, `RiderRegisterPage.jsx`
- `src/App.jsx` — Zero-dependency SPA router with `popstate` + global internal `<a>` click interception

---

## 3. Backend API Endpoints Expected (with Offline Fallbacks)
- `GET /cylinders` — Cylinder catalog
- `POST /orders` — Place COD order
- `GET /orders/track?phone=...` — Inline order tracking
- `GET /areas` — Dynamic delivery areas list
- `POST /auth/login`, `POST /auth/register` — Customer authentication
- `POST /auth/rider/login`, `POST /auth/rider/register` — Rider authentication & application

---

## 4. Deployment & Next Steps
- **Completed:** Deployed to Vercel with `Root Directory: frontend` (auto-deploys on `git push` to `master`).
- **Pending:**
  - Connect live backend API (`VITE_API_BASE_URL` in Vercel Environment Variables)
  - Build Rider / Staff Dashboard (`/staff` or `/rider/dashboard`)

---

## 5. Key Conventions & Gotchas (Quick Recall)
- **Install command:** Always use `npm install --legacy-peer-deps` (resolves `@vitejs/plugin-react` vs `workbox-build` `@babel/core` peer conflict).
- **Icons:** `lucide-react` v1.x does not export brand icons (use inline SVG for `Facebook`).
- **Language:** All customer-facing UI is in Bengali (except brand names `Bashundhara`, `Omera`, `Jamuna`, `bKash`, `Nagad`, and `৳`).
- **Build preference:** Skip running `npm run build` on minor edits unless requested.
