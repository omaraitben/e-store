# Multi-Vendor E-Commerce Platform

A responsive multi-vendor e-commerce application built with **Next.js** for the frontend and backend, **Supabase (PostgreSQL)** for persistent data, and **JWT** for authentication.

Customers can browse products, manage carts, and place orders containing products from multiple sellers. Each seller manages their own store, products, inventory, and orders. Administrators manage the platform, while board managers moderate reviews.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [User Roles](#user-roles)
- [Architecture](#architecture)
- [Database](#database)
- [Authentication and Security](#authentication-and-security)
- [Responsive Design](#responsive-design)
- [Pagination](#pagination)
- [Multi-Seller Orders and WhatsApp](#multi-seller-orders-and-whatsapp)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Migrations](#database-migrations)
- [Development Commands](#development-commands)
- [Project Structure](#project-structure)
- [Important Business Rules](#important-business-rules)

## Features

### Customer experience
- Register, sign in, and manage a personal profile.
- Browse products, categories, sellers, and product details.
- Search, filter, and sort products.
- Select product variants such as size and color.
- Add products to a cart and update quantities.
- Apply eligible coupons and discounts.
- Place orders and track order progress.
- Cancel orders when the cancellation policy allows it.
- Review products purchased through completed orders.
- Receive in-app notifications.

### Seller dashboard
- Manage store information and WhatsApp contact number.
- Create, update, deactivate, and manage own products.
- Manage product images, variants, prices, and inventory.
- View and manage only the seller's own orders.
- Confirm or reject incoming orders.
- Update order status through permitted transitions.
- View reviews for the seller's own products.
- View store-level sales and product analytics.
- Receive new-order and low-stock notifications.

### Administration
- Manage users and sellers.
- Ban and unban users.
- Manage products and categories across the platform.
- Manage all orders.
- Manage payment methods, cities, and delivery fees.
- Manage discounts and coupons.
- Moderate reviews and review reports.
- View platform analytics and audit logs.
- Manage platform settings and permissions.

### Review moderation
- Reviews are submitted in a pending state.
- Admins and board managers can approve, reject, hide, or restore reviews according to their permissions.
- Review reports and moderation actions are recorded.
- Only approved reviews are displayed publicly.

### Platform capabilities
- Multi-seller checkout.
- Seller-specific WhatsApp order messages.
- Inventory movement tracking.
- Notifications and notification preferences.
- Analytics events and daily aggregates.
- Audit logs for important actions.
- Database constraints, indexes, and transactional checkout operations.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | Next.js |
| Backend | Next.js Route Handlers / server-side application logic |
| Language | TypeScript |
| Database | Supabase (PostgreSQL) |
| Authentication | JWT |
| Database migrations | Version-controlled migration files |
| Styling | Responsive CSS / chosen UI styling system |
| API pagination | Page-based or cursor-based pagination |

The application uses Next.js for both the user interface and backend endpoints. Database access and authorization must happen on the server, not in browser code.

> The exact ORM, migration tool, CSS framework, and UI component library can be selected during implementation. Keep migrations independent of application runtime and commit every migration to version control.

## User Roles

The initial roles are:

| Role | Responsibility |
|---|---|
| `user` | Browse, purchase, track orders, and submit reviews |
| `seller` | Manage their own store, products, inventory, and orders |
| `admin` | Manage the entire platform |
| `panel_admin` | Perform explicitly permitted administrative tasks |
| `board_manager` | Moderate reviews and manage review reports |

### Authorization rules

- Customers can access only their own profile, cart, addresses, and orders.
- Sellers can access only their own store, products, inventory, seller orders, and seller analytics.
- Admins have platform-wide access.
- Board managers have review-moderation permissions only.
- Panel admins can perform only actions granted by their permissions.
- Every protected operation must be authorized on the server.

## Architecture

The application is organized into three main layers:

1. **Presentation layer:** Next.js pages and components for customers, sellers, and administrators.
2. **Application layer:** Next.js server-side logic and Route Handlers for authentication, validation, authorization, business rules, and pagination.
3. **Data layer:** Supabase Postgres accessed only through server-side database code.

Typical request flow:

```text
Browser
   |
   v
Next.js UI
   |
   v
Next.js Route Handler / Server Logic
   |
   +--> JWT authentication
   +--> Role and resource authorization
   +--> Input validation
   +--> Business logic
   |
   v
Database access layer
   |
   v
Supabase Postgres
```

Do not expose database credentials, signing secrets, or privileged database operations to the browser.

## Database

Supabase Postgres is the primary relational database.

The database schema is organized around these domains:

| Domain | Main tables |
|---|---|
| Users and access control | `users`, `roles`, `user_roles`, `permissions`, `role_permissions`, `user_addresses` |
| Sellers and stores | `sellers` |
| Catalog | `products`, `product_images`, `product_variants` |
| Categories | `categories`, `product_categories` |
| Delivery | `cities` |
| Shopping cart | `carts`, `cart_items` |
| Customer checkout | `orders` |
| Seller-specific orders | `seller_orders`, `seller_order_items` |
| Order history | `order_status_history` |
| Payments | `payment_methods`, `payments` |
| Discounts | `product_discounts`, `coupons`, `coupon_usages` |
| Inventory | `inventory_movements` |
| Reviews | `reviews`, `review_images`, `review_reports`, `review_moderation_actions` |
| Notifications | `notifications`, `notification_preferences` |
| Auditing | `audit_logs` |
| Analytics | `analytics_events`, `daily_analytics` |

### Database conventions

- Use UUID primary keys.
- Use `TIMESTAMPTZ` for timestamps.
- Use `DECIMAL` for monetary values.
- Use `JSONB` for flexible variant attributes and audit snapshots.
- Add foreign keys, unique constraints, check constraints, and indexes.
- Preserve product, variant, price, address, and seller WhatsApp snapshots in historical orders.
- Use soft deletion where historical order references must remain meaningful.

See the project database schema document for the complete table and relationship definitions.

## Authentication and Security

Authentication uses JWT.

Recommended implementation:

- Validate credentials on the server.
- Hash passwords with a password-hashing algorithm designed for credentials.
- Sign JWTs with a strong secret stored in environment variables.
- Set authentication cookies as `HttpOnly`, `Secure` in production, and an appropriate `SameSite` policy.
- Set token expiration and implement a deliberate refresh/re-authentication strategy if long-lived sessions are required.
- Never store passwords or JWT signing secrets in the database as plain text.
- Avoid storing authentication tokens in `localStorage`.
- Validate the token and user status on protected server requests.
- Enforce role permissions and resource ownership on every protected operation.
- Rate-limit login and other sensitive endpoints.
- Validate and restrict uploaded files.
- Use parameterized database queries.
- Never trust prices, totals, role names, seller IDs, or permissions supplied by the client.

JWT authentication does not replace authorization. For example, a seller request must verify that the requested `seller_order` belongs to the authenticated seller.

## Responsive Design

The interface must provide a modern, consistent experience on:

- **Mobile:** compact navigation, touch-friendly controls, readable content, and appropriately stacked layouts.
- **Tablet:** adaptive grids, balanced spacing, and layouts that use the available screen width.
- **Laptop and desktop:** full navigation, multi-column product grids, and dashboard layouts.

### Design requirements

- Use a mobile-first responsive approach.
- Use consistent typography, spacing, colors, and component styles.
- Make buttons and form controls comfortable to use on touch screens.
- Ensure product images preserve their aspect ratio and load efficiently.
- Provide responsive navigation and dashboards.
- Avoid horizontal overflow.
- Include loading, empty, validation-error, and failure states.
- Ensure sufficient contrast and keyboard accessibility.
- Reuse the same product display component for the public product page and seller product preview.

## Pagination

Product lists, seller orders, customer order history, reviews, users, and audit logs must be paginated.

Pagination should be supported by the backend API and reflected in the frontend.

Example request:

```http
GET /api/products?page=1&limit=20&sort=newest
```

Example response:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalItems": 125,
    "totalPages": 7,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

Frontend requirements:

- Display the current page and available navigation controls.
- Support next and previous page navigation.
- Allow a reasonable page-size selection where appropriate.
- Preserve search, filter, and sort parameters when changing pages.
- Reset to the first page when filters or search criteria change.
- Show loading and empty states.
- Do not fetch every record and paginate only in the browser.

For very large or frequently changing datasets, consider cursor-based pagination instead of offset pagination.

## Multi-Seller Orders and WhatsApp

A customer can place one checkout containing products from multiple sellers.

The order model separates the checkout into:

- `orders`: the customer's overall checkout.
- `seller_orders`: one order for each seller in that checkout.
- `seller_order_items`: the products belonging to each seller order.

Example:

```text
Customer checkout
|
+-- Main order
    |
    +-- Seller A order
    |   +-- Product 1
    |   +-- Product 2
    |
    +-- Seller B order
        +-- Product 3
```

Each seller can access and manage only their own seller order.

After checkout, the customer sees one WhatsApp contact action per seller order. Each action opens WhatsApp with that seller's number and a prefilled message containing that seller's order details.

Important:

- The customer sends the WhatsApp message manually.
- Opening WhatsApp does not prove that a message was sent.
- WhatsApp does not automatically confirm an order.
- The seller confirms or rejects the order in the application.
- Do not automatically open multiple WhatsApp windows.
- Preserve the seller WhatsApp number used at checkout in the seller order snapshot.

## Getting Started

### Prerequisites

Install the following:

- Node.js (use a currently supported LTS release).
- npm, pnpm, or another supported package manager.
- A Supabase project (or a local PostgreSQL instance for development).
- Git.

### 1. Clone the repository

```bash
git clone <repository-url>
cd <project-directory>
```

### 2. Install dependencies

Use the package manager corresponding to the lockfile:

```bash
npm install
```

### 3. Configure environment variables

Create a local environment file:

```bash
cp .env.example .env.local
```

Fill in the values described in [Environment Variables](#environment-variables).

### 4. Configure Supabase

Create a Supabase project, open **Project Settings → Database**, and copy the
connection string into `.env.local` as `SUPABASE_DATABASE_URL`.

Use the transaction pooler connection string (port `6543`) for serverless
deployments. The app also accepts `DATABASE_URL` as a fallback.

### 5. Run database migrations

Run the migration command configured by the project:

```bash
npm run db:migrate
```

If the project has seed data:

```bash
npm run db:seed
```

### 6. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

The migration and seed commands above are expected project scripts; configure them to call the selected migration tool.

## Environment Variables

Example `.env.example`:

```dotenv
# Application
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Supabase (Project Settings → Database → Connection string)
SUPABASE_DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require

# Optional Supabase API keys for storage/client integrations
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-with-your-anon-key
SUPABASE_SERVICE_ROLE_KEY=replace-with-your-service-role-key

# JWT
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=15m

# Optional refresh-token configuration, if implemented
JWT_REFRESH_SECRET=replace-with-another-long-random-secret
JWT_REFRESH_EXPIRES_IN=7d
```

Notes:

- Use strong, independently generated secrets.
- Never commit `.env.local` or production secrets.
- `NEXT_PUBLIC_` variables are exposed to the browser. Never prefix database credentials or JWT secrets with `NEXT_PUBLIC_`.
- Configure production cookie settings for HTTPS.

## Database Migrations

All database changes must be tracked through migration files.

Recommended workflow:

1. Create a migration for each schema change.
2. Review the generated SQL before applying it.
3. Apply migrations to the local development database.
4. Test the application against the migrated schema.
5. Commit migration files with the related code.
6. Apply migrations in staging before production.
7. Back up production data before risky schema changes.

Example migration layout:

```text
database/
└── migrations/
    ├── 0001_create_users_and_roles.sql
    ├── 0002_create_sellers_and_products.sql
    ├── 0003_create_categories_and_carts.sql
    ├── 0004_create_orders_and_seller_orders.sql
    ├── 0005_create_inventory_and_payments.sql
    ├── 0006_create_reviews_and_notifications.sql
    └── 0007_create_analytics_and_audit_logs.sql
```

Use the actual migration tool's commands in package scripts. Do not modify an already-applied migration to represent a new schema change; create a new migration instead.

## Development Commands

The exact scripts depend on the selected package manager and migration tool. A typical `package.json` may provide:

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run lint checks
npm run typecheck    # Run TypeScript checks
npm run db:migrate   # Apply database migrations
npm run db:seed      # Seed development data
```

## Project Structure

A suggested structure for a Next.js App Router application:

```text
.
├── public/
├── src/
│   ├── app/
│   │   ├── (store)/
│   │   ├── (auth)/
│   │   ├── dashboard/
│   │   ├── seller/
│   │   ├── admin/
│   │   └── api/
│   ├── components/
│   │   ├── ui/
│   │   ├── products/
│   │   ├── cart/
│   │   └── dashboard/
│   ├── features/
│   │   ├── auth/
│   │   ├── products/
│   │   ├── orders/
│   │   ├── sellers/
│   │   ├── reviews/
│   │   └── analytics/
│   ├── lib/
│   │   ├── auth/
│   │   ├── authorization/
│   │   ├── db/
│   │   ├── validation/
│   │   └── pagination/
│   └── types/
├── database/
│   ├── migrations/
│   └── seeds/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

This is a suggested organization, not a requirement. Keep database access, authentication, and authorization in server-only modules.

## Important Business Rules

1. A product belongs to exactly one seller.
2. A main order can contain multiple seller orders.
3. Each seller order belongs to exactly one seller.
4. A seller can manage only their own products, inventory, and seller orders.
5. Admins can manage platform-wide resources.
6. Board managers can moderate reviews but cannot manage orders or sellers.
7. Backend code calculates prices, discounts, delivery fees, and totals.
8. Checkout and inventory updates must be transaction-safe.
9. Stock must never become negative.
10. Historical orders preserve product, variant, price, address, and seller contact snapshots.
11. Every important order status transition is recorded.
12. Only eligible customers can review purchased products.
13. Only approved reviews are publicly visible.
14. WhatsApp is a communication channel, not proof of order acceptance or payment.
15. Analytics must enforce seller-level data isolation.
16. Important administrative and moderation actions are recorded in audit logs.
17. Frontend pagination must use paginated backend responses.

---

## Project Documentation

Keep the following project documents alongside this README:

- Database schema: table definitions, relationships, constraints, and indexes.
- System logic: roles, permissions, workflows, order lifecycle, and business rules.
