# গ্যাস লাগবে (Gas Lagbe) — Backend Project Status & Memory Bank

> **Last Updated:** 2026-12-04
> **Purpose:** Single source of truth for backend progress, architecture, and next steps so work can resume without reading prior chat history.

---

## 1. Tech Stack & Environment
- **Runtime & Framework:** Node.js (ESM `"type": "module"`), Express `^5.3.0`
- **Database & ORM:** Neon Serverless PostgreSQL (`@neondatabase/serverless` + `ws`), Drizzle ORM `^0.45.4`, Drizzle Kit `^0.31.11`
- **API Docs:** `swagger-jsdoc` + `swagger-ui-express` (enabled only when `NODE_ENV !== 'production'`)
- **Other:** `cors`, `dotenv` (`.env` holds `DATABASE_URL` and optional `PORT`)

---

## 2. Current File Structure
- `package.json` — Dependencies installed; no `start`/`dev` scripts configured yet.
- `drizzle.config.js` — PostgreSQL dialect, schema `./src/db/schema.js`, migrations output `./drizzle`, reads `process.env.DATABASE_URL`.
- `src/db/index.js` — Sets `neonConfig.webSocketConstructor = ws`, creates `Pool`, exports `db` with `schema`.
- `src/db/schema.js` — Production-ready PostgreSQL schema (10 enums, 10 tables, Drizzle `relations`, `CHECK` constraints, unique & query indexes).
- `src/swagger.js` — OpenAPI 3.0.0 spec (`Gas Delivery API`), scans `./src/index.js` and `./src/routes/*.js`.
- `src/index.js` — Express app setup (`cors`, `express.json`), `/api-docs` (non-prod), cylinder routes, listens on `PORT || 5000` in non-prod, exports `app` (Vercel-ready).

---

## 3. Database Schema (`src/db/schema.js`)
- **Enums:** `role` (`customer`, `rider`, `admin`), `valve_size` (`22mm`, `20mm`), `compatible_valve` (`22mm`, `20mm`, `universal`), `rider_approval_status` (`pending`, `approved`, `rejected`, `suspended`), `order_item_type` (`cylinder`, `accessory`), `order_type` (`refill`, `new_package`), `order_status` (`pending`, `assigned`, `on_the_way`, `delivered`, `cancelled`), `payment_method` (`COD`, `bKash`, `Nagad`), `inventory_change_type` (`plant_refill`, `order_delivery`, `empty_return`, `damaged`, `manual_adjust`), `inquiry_status` (`new`, `contacted`, `converted`, `closed`).
- **Tables (10):**
  1. `areas` — `id`, `name` (unique), `bnName`, `deliveryCharge`, `isActive`, `createdAt`
  2. `users` — `id`, `name`, `phone` (unique), `passwordHash`, `role`, `defaultAddress`, `defaultAreaId` (FK `areas`), `latitude`, `longitude`, `isActive`, `createdAt`, `updatedAt`
  3. `rider_profiles` — `userId` (PK/FK `users`), `nidNumber`, `drivingLicense`, `areaId` (FK `areas`), `approvalStatus`, `isAvailable`, `approvedBy`, `approvedAt`, `createdAt`, `updatedAt`
  4. `cylinders` — `id`, `brand`, `weightKg`, `valveSize`, `refillPrice`, `newPackagePrice`, `filledStock`, `emptyStock`, `damagedStock`, `isActive`, `updatedAt` (`UNIQUE(brand, weightKg, valveSize)`)
  5. `accessories` — `id`, `name` (unique), `compatibleValve`, `price`, `stock`, `isActive`, `updatedAt`
  6. `orders` — `id`, `trackingCode` (unique), `customerId` (FK `users`, required — no guest orders), `customerName`, `customerPhone` (indexed for login-free tracking), `riderId`, `areaId`, `deliveryAddress`, `latitude`, `longitude`, `subtotal`, `deliveryCharge`, `totalAmount`, `paymentMethod`, `paymentTrxId`, `isPaid`, `status`, `cancellationReason`, `deliveredAt`, `reminderSentAt`, `createdAt`, `updatedAt`
  7. `order_items` — `id`, `orderId` (FK `orders`), `itemType`, `cylinderId`, `accessoryId`, `orderType`, `quantity`, `unitPrice`, `emptyReturned` (refill return count per cylinder line item)
  8. `rider_cash_ledger` — `id`, `riderId`, `orderId` (unique FK `orders`), `amountCollected`, `isSettledWithAdmin`, `settledBy`, `settledAt`, `note`, `createdAt`
  9. `inventory_logs` — `id`, `cylinderId`, `changeType`, `filledDelta`, `emptyDelta`, `damagedDelta`, `orderId`, `actorId`, `note`, `createdAt`
  10. `b2b_inquiries` — `id`, `businessName`, `contactName`, `phone`, `areaId`, `estimatedQty`, `message`, `status`, `createdAt`

---

## 4. Implemented API Endpoints (`src/index.js`)
- `GET /api-docs` — Swagger UI (dev only, CDN assets).
- `GET /api/cylinders` — Returns all rows from `cylinders`.
- `POST /api/cylinders` — Inserts a new cylinder (`brand`, `weightKg`, `refillPrice`, `newPackagePrice`, optional `filledStock`, `emptyStock`).

---

## 5. Pending / Next Steps
- [x] Sync Neon DB with `npx drizzle-kit push` (completed).
- [ ] Add `dev` / `start` / `db:push` scripts to `package.json`.
- [ ] Refactor routes into `src/routes/*.js` + add validation & JWT/RBAC middleware.
- [ ] Implement endpoints expected by frontend (`GET /areas`, `POST /auth/*`, `POST /auth/rider/*`, `GET /cylinders`, `POST /orders`, `GET /orders/track?phone=...`, B2B inquiry, rider/admin dashboards, `rider_cash_ledger`, `inventory_logs`).
