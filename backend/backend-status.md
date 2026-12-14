# গ্যাস লাগবে (Gas Lagbe) — Backend Project Status & Memory Bank

> **Last Updated:** 2026-12-14
> **Purpose:** Single source of truth for backend progress, architecture, and next steps so work can resume without reading prior chat history.

---

## 1. Tech Stack & Environment
- **Runtime & Framework:** Node.js (ESM `"type": "module"`), Express `^5.3.0`
- **Database & ORM:** Neon Serverless PostgreSQL (`@neondatabase/serverless` + `ws`), Drizzle ORM `^0.45.4`, Drizzle Kit `^0.31.11`
- **Auth & Security:** `bcryptjs`, `jsonwebtoken` (`.env` needs `DATABASE_URL`, `JWT_SECRET`, optional `PORT`, `SEED_ADMIN_PHONE`, `SEED_ADMIN_PASSWORD`)
- **API Docs:** `swagger-jsdoc` + `swagger-ui-express` (enabled only when `NODE_ENV !== 'production'`)

---

## 2. Current File Structure
- `package.json` — Scripts: `start`, `dev` (`node --watch`), `db:push`, `db:seed`.
- `vercel.json` — Vercel serverless routing (`@vercel/node` -> `src/index.js`).
- `drizzle.config.js` — PostgreSQL dialect, schema `./src/db/schema.js`, output `./drizzle`.
- `src/db/index.js` — Neon serverless `Pool` + `ws` WebSocket constructor, exports `db`.
- `src/db/schema.js` — 10 enums, 10 tables, Drizzle `relations`, `CHECK` constraints, unique & query indexes (pushed to Neon).
- `src/db/seed.js` — Idempotent seed for 10 Chapainawabganj `areas`, 3 `cylinders`, 3 `accessories`, and optional `admin` user (via env).
- `src/middleware/auth.js` — `requireAuth` (JWT Bearer) and `requireRole(...roles)` RBAC middleware.
- `src/routes/cylinders.routes.js` — `GET /api/cylinders` (public), `POST /api/cylinders` & `PATCH /api/cylinders/:id` (admin-only).
- `src/routes/areas.routes.js` — `GET /api/areas` (active delivery areas ordered by id).
- `src/routes/inquiries.routes.js` — `POST /api/b2b-inquiries` (public), `GET /api/b2b-inquiries` & `PATCH /api/b2b-inquiries/:id` (admin).
- `src/routes/auth.routes.js` — Customer/Admin/Rider auth (`register`, `login`, `rider/register`, `rider/login`, `me`).
- `src/routes/orders.routes.js` — `GET /api/orders` (admin), `PATCH /api/orders/:id/status` (admin/rider), `POST /api/orders` (customer COD order) & `GET /api/orders/track?phone=...`.
- `src/swagger.js` — OpenAPI 3.0.0 spec scanning `./src/index.js` and `./src/routes/*.js`.
- `src/index.js` — Express app (`cors`, `express.json`), `/api-docs` (non-prod), `/api/health`, mounts `/api/cylinders`, `/api/areas`, `/api/b2b-inquiries`, `/api/auth`, exports `app`.

---

## 3. Database Schema (`src/db/schema.js`)
- **Enums:** `role`, `valve_size`, `compatible_valve`, `rider_approval_status`, `order_item_type`, `order_type`, `order_status`, `payment_method`, `inventory_change_type`, `inquiry_status`.
- **Tables (10):** `areas`, `users`, `rider_profiles`, `cylinders`, `accessories`, `orders` (`customerId` required, `customerPhone` indexed for login-free tracking), `order_items` (`emptyReturned` per cylinder line item), `rider_cash_ledger` (`orderId` unique), `inventory_logs`, `b2b_inquiries`.

---

## 4. Implemented API Endpoints
- `GET /api/health` — Health check (`{ success: true, status: 'ok' }`).
- `GET /api-docs` — Swagger UI (dev only).
- `GET /api/cylinders` — Fetch all cylinders.
- `POST /api/cylinders` — Add new cylinder (protected: `admin`).

- `GET /api/areas` — Fetch active delivery areas (`id`, `name`, `bnName`, `deliveryCharge`).
- `POST /api/b2b-inquiries` — Submit B2B inquiry (`phone` required, optional `businessName`, `contactName`, `areaId`, `estimatedQty`, `message`).
- `POST /api/auth/register`, `POST /api/auth/login` — Customer/Admin registration & JWT login.
- `POST /api/auth/rider/register`, `POST /api/auth/rider/login` — Rider application (`pending` approval) & approved rider JWT login.
- `GET /api/auth/riders` — List riders with optional `?status=all|pending|approved|rejected` filter (default `approved`; `all` includes `approvalStatus`, `nidNumber`, `licenseNumber`) (protected: `admin`).
- `PATCH /api/auth/riders/:id/approval` — Update rider `approvalStatus` (`approved` / `rejected` / `pending`) (protected: `admin`).
- `GET /api/auth/me` — Get current authenticated user profile (`requireAuth`).
- `GET /api/orders` — List recent orders with items, rider, area & `cashSettled` status (protected: `admin`, `rider`; riders see only their own + `pending` orders).
- `PATCH /api/orders/:id/status` — Update order status / optional `riderId` (protected: `admin`, `rider` with ownership check; auto-inserts `rider_cash_ledger` entry on `delivered`).
- `POST /api/orders/ledger/:riderId/settle` — Settle all unsettled `rider_cash_ledger` entries for a rider (protected: `admin`).
- `PATCH /api/cylinders/:id` — Update cylinder stock and refill price (protected: `admin`).
- `GET /api/b2b-inquiries`, `PATCH /api/b2b-inquiries/:id` — List & update B2B leads (protected: `admin`).
- `POST /api/orders` — Place COD order (`requireAuth`, `customer` or `admin`, decrements cylinder stock in transaction).
- `GET /api/orders/track?phone=...` — Track orders by `customerPhone` or `trackingCode`.

---

## 5. Pending / Next Steps (Master Plan)
- [x] **Phase 1:** `package.json` scripts, `bcryptjs` + `jsonwebtoken`, `auth.js` middleware, `seed.js`, `routes/cylinders.routes.js`.
- [x] **Phase 2:** Public catalog & areas (`GET /api/areas`, `POST /api/b2b-inquiries`) + connected frontend `useDeliveryAreas.js` & `Footer.jsx`.
- [x] **Phase 3:** Auth endpoints (`src/routes/auth.routes.js`) + connected frontend `AuthContext.jsx`, `axios.js`, `AuthForm.jsx`, `Navbar.jsx`.
- [x] **Phase 4:** Orders & tracking (`POST /api/orders`, `GET /api/orders/track?phone=...`) + connect `CheckoutModal` & `Navbar` track drawer.
- [x] **Phase 5:** End-to-end testing & Vercel deployment.
- [x] **Phase 6 (Rider Cash Ledger & GPS):** `POST /api/orders` stores optional `latitude`/`longitude`, `PATCH /api/orders/:id/status` enforces rider ownership and records `rider_cash_ledger` on `delivered`, and `POST /api/orders/ledger/:riderId/settle` settles rider cash in PostgreSQL.
