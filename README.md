# Souq — single-store e-commerce (Google Sheets backend)

A small Next.js store with **no database**: all catalog/order data lives in a
Google Sheet. There are exactly **two accounts** — one admin (who is also the
sole seller) and one customer — hardcoded in a server-only JSON file.

## Accounts (the only two users)

Defined in `private/users.json`. That folder is outside `public/` and `src/`,
is read only by server code (`src/lib/auth.ts`, via `fs`), and the browser
cannot reach it (`GET /private/users.json` → 404). Passwords are bcrypt hashes.

| Role | Email | Default password |
|---|---|---|
| `admin` (also the seller) | `admin@store.local` | `Admin123!` |
| `customer` | `customer@store.local` | `Customer123!` |

- There is **no registration** and **no way to add users or admins** from the
  UI or API — the admin cannot create other admins. To change a password:
  `npm run users:hash -- YourNewPassword`, paste the hash into
  `private/users.json`, restart. Change the defaults before production.
- The admin's `whatsapp` number in `users.json` receives order confirmations.

## Roles & routes

Only two roles remain: `admin` and `customer` (`src/lib/types.ts`).
The old `seller`, `panel_admin`, `board_manager` roles, the permission
system, and the `/seller`, `/board`, `/register` areas are gone.

| Area | Paths |
|---|---|
| Store | `/`, `/products`, `/products/[slug]`, `/categories`, `/cart`, `/checkout`, `/orders`, `/orders/[id]`, `/account` |
| Auth | `/login` (no register) |
| Admin (= seller) | `/admin`, `/admin/products`, `/admin/products/new`, `/admin/products/[id]/edit`, `/admin/categories`, `/admin/orders`, `/admin/orders/[id]`, `/admin/reviews` |

Removed: users/roles/sellers management, analytics, audit logs, coupons,
cities, payment methods, notifications, addresses, review moderation board.

## Google Sheets backend

Tabs (row 1 = headers, created by the setup script):

- `Products`: `id, slug, name, description, price, compareAtPrice, categorySlug, imageUrl, stock, active, createdAt`
- `Categories`: `id, slug, name`
- `Orders`: `id, customerEmail, customerName, phone, city, address, notes, status, subtotal, deliveryFee, total, items (JSON), createdAt, updatedAt`
- `Reviews`: `id, productId, customerEmail, authorName, rating, title, body, approved, createdAt`

Implementation: `src/lib/sheets.ts` (service-account JWT → access token →
Sheets API v4, server-only) + `src/lib/store.ts` (typed CRUD). Checkout
re-reads prices/stock from the sheet and decrements stock; client prices are
never trusted. Cart lives in the browser (`localStorage`).

**Local dev fallback:** without `GOOGLE_*` env vars the same code uses
`private/store.json`, seeded with the demo catalog (`src/lib/demo-data.ts`)
and the images in `public/products/`. This keeps the app runnable before a
sheet exists. `GET /api/health` reports which backend is active.

### Connect a real Google Sheet

There is no single Google "API key": the key lives in **`.env`** (never commit
it) as a service-account credential — `GOOGLE_SHEET_ID` + either
`GOOGLE_CREDENTIALS_JSON` or `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY`
(see `.env.example`).

1. Create a Google Sheet; copy the ID from its URL → `GOOGLE_SHEET_ID` in `.env`.
2. Google Cloud Console → create a **service account** → download its JSON key.
3. Share the sheet with the service-account email as **Editor**.
4. Put the key in `.env` — either `GOOGLE_CREDENTIALS_JSON=<whole JSON, one line>`
   or `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY`.
5. Run `npm run sheets:init` (alias `sheets:setup`) — creates the
   Products/Categories/Orders/Reviews tabs + headers and seeds the demo
   catalog (idempotent: re-running never duplicates). `npm run products:init`
   does only the Products tab + demo products. Add your own products in the
   sheet or via `/admin/products/new` (admin only).
6. `npm run dev`

## Commands

```bash
npm run dev            # http://localhost:8082 (port set in package.json scripts + .env PORT)
npm run build          # production build
npm run lint
npm run typecheck
npm run sheets:init    # create sheet tabs/headers + seed demo data (idempotent)
npm run products:init  # only the Products tab + seed demo products
npm run users:hash -- <password>   # bcrypt hash for private/users.json
```

## Environment

See `.env.example`: `JWT_SECRET` (required, ≥32 chars in production),
`DELIVERY_FEE`, `NEXT_PUBLIC_CURRENCY`, and the `GOOGLE_*` vars above.
Supabase/Postgres/Drizzle dependencies and migrations have been removed.
