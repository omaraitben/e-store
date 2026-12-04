# E-commerce Platform — Build Plan

> **Purpose:** Use this document as the implementation prompt and step-by-step execution plan for an AI coding agent or development team.
>
> **Project:** Multi-vendor e-commerce platform  
> **Frontend and backend:** Next.js (full-stack)  
> **Database:** PostgreSQL  
> **Authentication:** JWT-based authentication  
> **Database changes:** Versioned migrations  
> **Target devices:** Mobile, tablet, and desktop

---

## 1. Instructions for the coding agent

You are the lead full-stack engineer responsible for building this application.

Build the platform incrementally. Follow the phases in this document in order. Do not attempt to implement the entire application in one step.

### Mandatory working rules

1. **Inspect before changing.** First inspect the repository, existing code, package manager, scripts, and current database setup. Do not overwrite working code without understanding it.
2. **Plan each phase.** Before implementing a phase, list the files and database objects that will be created or changed.
3. **Work in small, verifiable steps.** Implement one feature at a time, run its checks, and fix failures before moving forward.
4. **Use PostgreSQL as the source of truth.** Do not keep important business data only in frontend state or browser storage.
5. **Use migrations.** Every schema change must be represented by a versioned, repeatable database migration. Do not rely on manually editing a production database.
6. **Validate on the server.** Client-side validation is for user experience only. Revalidate all input, prices, permissions, stock, and ownership on the server.
7. **Enforce authorization on every protected operation.** Hiding a button is not access control. Check the authenticated user, role, permission, and resource ownership in the backend.
8. **Keep seller data isolated.** A seller must never access another seller's products, orders, customers, inventory, or analytics by changing an ID in a request.
9. **Use transactions for critical operations.** Checkout, inventory reservation, coupon usage, order creation, and status changes must be atomic.
10. **Do not invent project decisions.** If an important business rule is not specified, document the alternatives and ask for a decision before implementing it.
11. **Avoid unnecessary dependencies.** Choose libraries only when they solve a real project need. Explain significant technology choices.
12. **Do not leave fake functionality.** Do not use placeholder success responses, mock data in production paths, or buttons that do nothing.
13. **Keep documentation current.** Update setup instructions, environment variables, API documentation, and migration instructions as the project evolves.
14. **Never expose secrets.** Use environment variables; never commit database passwords, JWT secrets, API keys, or private credentials.
15. **At the end of every phase**, report:
    - What was implemented
    - Important files changed
    - Database migrations added
    - Commands and tests executed
    - Test results
    - Known issues or decisions still needed
    - The next recommended phase

### Definition of done

A feature is complete only when:
- Its main success path works.
- Invalid input is handled.
- Unauthorized access is rejected.
- Relevant ownership checks are present.
- Loading, empty, and error states are handled in the UI.
- Database constraints and indexes are appropriate.
- Automated tests cover important behavior.
- The feature works at mobile, tablet, and desktop widths.
- Documentation is updated where necessary.

---

## 2. Product requirements and roles

Implement these roles:

- `user`
- `seller`
- `admin`
- `panel_admin`
- `board_manager`

### User

A customer can:
- Register, sign in, sign out, and manage their profile.
- Browse, search, filter, sort, and paginate products.
- Browse product categories and product details.
- Add products and variants to a cart.
- Submit an order and provide delivery information.
- View their orders and order status.
- Cancel an order when its status allows cancellation.
- Review eligible purchased products.
- Report reviews and receive notifications.

### Seller

A seller can:
- Manage their own store profile and WhatsApp number.
- Create, edit, deactivate, and manage their own products.
- Manage product images, variants, SKUs, and inventory.
- View and manage only their own seller orders.
- Confirm or reject pending seller orders.
- Update the status of their orders through permitted transitions.
- View reviews for their own products.
- View their own sales and product analytics.

A seller is also the manager of their own orders. There is no separate `orders_manager` role.

### Admin

An admin can manage the platform:
- Users, sellers, and roles.
- Products and categories.
- Orders and order status.
- Payments and payment methods.
- Cities and delivery configuration.
- Discounts and coupons.
- Reviews and moderation.
- Notifications.
- Platform analytics.
- Audit logs and platform settings.

### Panel admin

A panel admin can perform only the actions explicitly granted through assigned permissions. They must not be able to grant themselves permissions or change system-level administrator access.

### Board manager

A board manager handles review moderation and review reports. They must not manage users, sellers, products, orders, or platform settings unless a separate explicit permission is later approved.

### Authorization principles

- Use role-based access control with explicit permissions.
- Enforce permissions in server-side code.
- Derive the seller identity from the authenticated session/token and database.
- Never trust `seller_id`, `user_id`, role names, prices, totals, or permissions sent by the browser.
- Apply resource ownership checks to every seller operation.
- Record sensitive administrative actions in audit logs.

---

## 3. Architecture and engineering foundations

### 3.1 Inspect and establish the project

- Inspect the repository and identify the existing Next.js version and app structure.
- Identify the package manager and existing conventions.
- Check whether PostgreSQL is already configured.
- Check existing tests, linting, formatting, and TypeScript settings.
- Preserve useful existing code.
- Create a short architecture decision record for significant choices.

### 3.2 Application architecture

Use Next.js for both the frontend and backend:
- Frontend pages and components.
- Server-side application logic.
- Route handlers or server actions where appropriate.
- Authentication and authorization services.
- Database access and transaction handling.
- Background work only if and when a real requirement needs it.

Keep business logic out of presentation components. Organize the code into clear modules such as:
- `auth`
- `users`
- `roles`
- `sellers`
- `catalog`
- `categories`
- `cart`
- `checkout`
- `orders`
- `inventory`
- `reviews`
- `notifications`
- `discounts`
- `delivery`
- `payments`
- `analytics`
- `audit`

Choose an ORM/query layer and migration tool after inspecting the repository. Document the choice. The migration tool must support PostgreSQL and versioned migrations.

### 3.3 Environment and local development

Create:
- `.env.example` with variable names and safe example placeholders.
- Local development instructions.
- PostgreSQL setup instructions.
- Migration and seed commands.
- Test commands.
- Production build and deployment instructions.

Expected configuration includes:
- PostgreSQL connection string.
- JWT signing secret or key configuration.
- Application base URL.
- File/image storage configuration.
- Email provider configuration if email notifications are enabled.
- Any external integration credentials.

Do not put actual secrets in `.env.example`.

### 3.4 Code quality

Configure and use:
- TypeScript strict mode.
- ESLint.
- Code formatting.
- Consistent error handling.
- Structured server-side logging.
- Input validation schemas.
- Automated tests.
- Clear API response conventions.

---

## 4. Database implementation plan

Use PostgreSQL, UUID primary keys, appropriate foreign keys, timestamps, constraints, and indexes. Use `NUMERIC`/`DECIMAL` for money, never floating-point types for financial values.

Create migrations in dependency order.

### Phase database-1: identity and access

Create:
- `users`
- `roles`
- `user_roles`
- `permissions`
- `role_permissions`
- `user_addresses`

Seed the five initial roles. Create a safe initial administrator bootstrap process. Do not hardcode production administrator credentials.

### Phase database-2: sellers and catalog

Create:
- `sellers`
- `products`
- `product_images`
- `product_variants`
- `categories`
- `product_categories`
- `cities`

Decide and enforce how inventory works for products with no variants. A recommended approach is to represent a simple product with a default variant so all stock is managed consistently.

### Phase database-3: cart and orders

Create:
- `carts`
- `cart_items`
- `orders`
- `seller_orders`
- `seller_order_items`
- `order_status_history`

Use a parent order for the customer's checkout and one seller order per seller. Snapshot product name, SKU, variant attributes, unit price, seller WhatsApp number, delivery information, and other historical values needed to preserve the original order details.

### Phase database-4: payments and promotions

Create:
- `payment_methods`
- `payments`
- `product_discounts`
- `coupons`
- `coupon_usages`

Do not treat a WhatsApp message as proof of payment. The initial payment workflow must be explicitly defined before payment status is implemented.

### Phase database-5: inventory

Create:
- `inventory_movements`

Choose one consistent inventory policy:
- Reserve stock during checkout and release it when an order is rejected/cancelled/expired; or
- Deduct stock at a clearly defined confirmation point.

Use transactions, row locks or safe atomic updates, and database constraints to prevent negative stock and overselling.

### Phase database-6: reviews and moderation

Create:
- `reviews`
- `review_images`
- `review_reports`
- `review_moderation_actions`

Enforce one review per eligible order item. Verify the purchase and customer ownership on the server. Only approved reviews are public. Board managers can moderate and hide/reject reviews according to permissions, but cannot permanently delete them.

### Phase database-7: notifications

Create:
- `notifications`
- `notification_preferences`

Start with in-app notifications. Add email or WhatsApp notifications only when the relevant provider and delivery behavior are configured.

### Phase database-8: analytics and audit

Create:
- `analytics_events`
- `daily_analytics`
- `audit_logs`

Define revenue calculations clearly and avoid counting both parent orders and seller orders as separate sales. Do not log passwords, JWTs, secrets, or sensitive payment credentials.

### Database integrity checklist

- Add foreign keys and indexes for common lookup paths.
- Add checks for positive quantities, valid ratings, and non-negative money/stock.
- Enforce unique emails/usernames, SKUs, references, and other business identifiers.
- Handle nullable-column uniqueness correctly in PostgreSQL.
- Enforce that an order status history record belongs to exactly one order level: parent order or seller order.
- Enforce one review per order item.
- Ensure a seller order's items belong to that seller.
- Use soft deletion where historical records must remain valid.
- Use database transactions for multi-table business operations.
- Test migrations from an empty database and test rollback strategy where supported.

---

## 5. Implementation phases

Do not skip ahead. Complete and verify each phase before moving to the next.

### Phase 0 — Repository audit and implementation blueprint

Tasks:
- Inspect the complete repository.
- Identify existing functionality and gaps.
- Confirm Next.js routing structure and deployment assumptions.
- Confirm package manager and scripts.
- Identify database tooling already present.
- Produce a concise architecture diagram and module plan.
- List unresolved business decisions.

Deliverables:
- Repository audit.
- Architecture plan.
- Initial task breakdown.
- List of decisions requiring product-owner approval.

Acceptance criteria:
- No existing working functionality has been removed.
- The team understands the current codebase.
- Major implementation decisions are documented.

### Phase 1 — Project foundation

Tasks:
- Configure TypeScript and strict checks.
- Configure linting and formatting.
- Establish application module boundaries.
- Configure PostgreSQL connection management.
- Select ORM/query layer and migration tool.
- Add environment variable validation.
- Add centralized error handling and structured logging.
- Add health-check endpoint.
- Add test infrastructure.
- Create the first migration and verify it runs.

Deliverables:
- Working Next.js application.
- PostgreSQL connection.
- Migration workflow.
- `.env.example`.
- Development documentation.

Acceptance criteria:
- The application starts locally.
- It can connect to PostgreSQL.
- Migrations run against an empty database.
- Lint, typecheck, and tests run successfully.

### Phase 2 — Database schema and seed data

Tasks:
- Implement the database phases listed above in dependency order.
- Add constraints and indexes.
- Add development seed data for roles, permissions, categories, cities, and safe test accounts.
- Add migration tests or documented migration verification.
- Confirm the schema matches the approved business logic.

Deliverables:
- Complete initial database schema.
- Versioned migrations.
- Development seed script.
- Database relationship documentation.

Acceptance criteria:
- A clean database can be created from migrations.
- Seed scripts are repeatable or safely guarded.
- Constraints prevent invalid core data.
- No production secrets or default passwords are committed.

### Phase 3 — Authentication and authorization

Tasks:
- Implement registration and login.
- Implement logout and token/session invalidation strategy.
- Implement JWT verification on protected server operations.
- Prefer secure `HttpOnly`, `Secure`, and appropriate `SameSite` cookies for browser authentication.
- Define token expiry, refresh strategy, and signing-key rotation approach.
- Hash passwords with a modern password-hashing algorithm.
- Implement profile and address management.
- Implement role and permission checks.
- Implement account activation, banning, and relevant admin controls.
- Add rate limiting and safe authentication error messages.
- Add password reset and email verification if included in the launch scope.

Deliverables:
- Authentication flows.
- Protected route/server utilities.
- Permission service.
- Account management.

Acceptance criteria:
- Anonymous users cannot access protected resources.
- Users cannot change their own roles or permissions.
- Expired or invalid tokens are rejected.
- Passwords are never stored in plaintext.
- Authorization tests cover every role.

### Phase 4 — Shared application UI and responsive design

Tasks:
- Establish the design system: colors, typography, spacing, borders, shadows, and reusable components.
- Build responsive navigation and page layouts.
- Build form fields, buttons, dialogs, tables, badges, alerts, pagination, loading states, and empty states.
- Create role-aware navigation.
- Implement responsive behavior for mobile, tablet, and desktop.
- Ensure accessible labels, keyboard navigation, and visible focus states.

Deliverables:
- Shared component library.
- Responsive application shell.
- Design tokens and reusable layouts.

Acceptance criteria:
- Main layouts work at mobile, tablet, and laptop/desktop widths.
- Components have consistent behavior and visual styling.
- No critical navigation or form interaction requires a desktop-only layout.

### Phase 5 — Public storefront and product catalog

Tasks:
- Build the home page.
- Build category navigation and category pages.
- Build product listing pages.
- Implement server-side search, filtering, sorting, and pagination.
- Build product detail pages with images and variants.
- Show product availability and approved reviews.
- Add SEO metadata and appropriate product URLs.
- Add proper not-found and error states.

Deliverables:
- Public storefront.
- Category browsing.
- Product search and product details.

Acceptance criteria:
- Product lists are paginated on the server.
- Search/filter/sort combinations work together.
- Inactive or unavailable products are handled correctly.
- Product details display the correct variant and price.
- Public pages do not expose private seller or customer information.

### Phase 6 — Seller onboarding and seller dashboard

Tasks:
- Create seller application/activation flow according to the approved business policy.
- Link seller profiles to user accounts.
- Build seller dashboard layout.
- Build store profile editor.
- Add WhatsApp number management and validation.
- Add seller-only route protection.
- Build seller product list and seller order navigation.
- Implement seller-scoped queries on the server.

Deliverables:
- Seller onboarding/activation.
- Seller dashboard.
- Store settings.

Acceptance criteria:
- A seller can access only their own seller workspace.
- Changing IDs in requests cannot expose another seller's data.
- Inactive sellers cannot perform restricted seller operations.

### Phase 7 — Product and inventory management

Tasks:
- Build product create/edit/deactivate workflows.
- Build image upload and image ordering.
- Build category assignment.
- Build variant and SKU management.
- Build stock adjustment workflows.
- Record every inventory change in `inventory_movements`.
- Validate price, variant ownership, and stock on the server.
- Reuse the same product preview component across seller forms and storefront where appropriate.

Deliverables:
- Seller product management.
- Image and variant management.
- Inventory management.

Acceptance criteria:
- Sellers can modify only their own products.
- Invalid prices and stock values are rejected.
- Stock changes are auditable.
- Product image upload validates file type and size.
- Historical order data remains intact when a product is edited or deactivated.

### Phase 8 — Cart and checkout

Tasks:
- Implement cart creation and item management.
- Validate product status, seller status, variant, price, and stock on every cart/checkout operation.
- Recalculate all totals on the server.
- Implement coupon validation and usage limits.
- Collect customer and delivery snapshots.
- Group cart items by seller.
- Create one parent `orders` record and one `seller_orders` record per seller.
- Create seller order items with historical snapshots.
- Reserve or deduct stock according to the approved inventory policy.
- Clear or update the cart only after successful transaction completion.
- Protect checkout against duplicate submissions.

Deliverables:
- Persistent cart.
- Checkout flow.
- Multi-seller order creation.

Acceptance criteria:
- A checkout containing products from multiple sellers creates one parent order and separate seller orders.
- Client-supplied prices and totals are ignored.
- Stock cannot be oversold under concurrent checkout.
- A failed checkout does not leave partial orders or incorrect inventory.
- Coupon usage is transaction-safe.

### Phase 9 — WhatsApp seller ordering

Tasks:
- Generate a separate WhatsApp message for each seller order.
- Use the seller WhatsApp number snapshot saved on the seller order.
- Include the seller order reference, relevant items, quantities, customer contact/delivery details required for fulfillment, and order total.
- URL-encode message text correctly.
- Display one WhatsApp action per seller order on the customer confirmation/order page.
- Let the customer manually open and send each message.
- Track only that the WhatsApp action was initiated/opened when observable; do not claim the message was delivered or sent.
- Require sellers to confirm or reject orders in the application.

Deliverables:
- Seller-specific WhatsApp message generation.
- Customer order confirmation UI.
- Seller confirmation/rejection workflow entry point.

Acceptance criteria:
- Each seller receives only their own items in their message.
- Each seller order uses the correct saved seller contact number.
- The customer can open each seller conversation.
- WhatsApp opening does not automatically mark the order as accepted or paid.

### Phase 10 — Seller order management and customer order tracking

Tasks:
- Build seller order list and detail pages.
- Allow sellers to confirm or reject pending seller orders.
- Allow permitted processing/shipping/delivery status transitions.
- Validate transitions on the server.
- Build customer order history and order detail pages.
- Allow customer cancellation only in permitted states.
- Maintain status history.
- Derive or transactionally maintain parent order status from seller order states.
- Add clear partial confirmation/rejection states for multi-seller orders.

Deliverables:
- Seller order management.
- Customer order tracking.
- Order status history.

Acceptance criteria:
- Sellers can update only their own seller orders.
- Invalid status transitions are rejected.
- Customers can see the state of each seller order.
- Parent order status accurately represents its seller orders.
- Every status change is recorded with actor and timestamp.

### Phase 11 — Reviews and moderation

Tasks:
- Allow eligible customers to review purchased products.
- Verify completed purchase and order-item ownership on the server.
- Enforce one review per order item.
- Support rating, title, comment, and optional images.
- Show only approved reviews publicly.
- Allow users to report reviews.
- Build board manager moderation queue.
- Support approve, reject, hide, and report-resolution actions according to permissions.
- Record moderation actions.
- Build admin review management.

Deliverables:
- Customer review system.
- Review reporting.
- Board manager moderation panel.
- Admin review management.

Acceptance criteria:
- Unverified purchases cannot submit eligible-purchase reviews.
- A customer cannot review another customer's order item.
- Duplicate reviews are rejected.
- Hidden/rejected reviews are not publicly displayed.
- Moderation actions are auditable.

### Phase 12 — Notifications

Tasks:
- Create in-app notification service.
- Notify customers about relevant order changes.
- Notify sellers about new seller orders.
- Notify users about review moderation or other relevant events.
- Build notification list, unread count, mark-as-read, and preferences.
- Avoid duplicate notifications when events are retried.
- Add email/WhatsApp delivery only after provider configuration and consent rules are defined.

Deliverables:
- In-app notifications.
- Notification preferences.
- Notification event integration.

Acceptance criteria:
- Notifications are sent to the correct recipient.
- A seller never receives another seller's private order details.
- Read state persists.
- Retried events do not create uncontrolled duplicates.

### Phase 13 — Admin and panel administration

Tasks:
- Build admin dashboard.
- Implement user and seller management.
- Implement product/category management.
- Implement platform order management.
- Implement city and delivery configuration.
- Implement payment method management.
- Implement discount and coupon management.
- Implement role/permission administration.
- Build panel admin permission assignment and scoped panel.
- Ensure panel admins cannot grant privileges beyond their authority.
- Add confirmation for destructive or high-impact actions.

Deliverables:
- Admin dashboard.
- Panel admin dashboard.
- Platform management tools.

Acceptance criteria:
- Every admin operation checks permissions server-side.
- Panel admins can perform only explicitly granted actions.
- Privilege escalation is prevented.
- Important admin actions are written to audit logs.

### Phase 14 — Payments and delivery rules

Tasks:
- Finalize delivery fee policy: one fee per whole checkout or a fee per seller order.
- Finalize whether payment is cash on delivery, manual transfer, online payment, or a combination.
- Implement only the approved payment methods.
- Define payment state transitions and reconciliation.
- If a payment provider is integrated, verify payment callbacks/webhooks securely.
- Support refunds only when the business rules and provider integration are defined.
- Ensure payment state is never inferred from a WhatsApp conversation.

Deliverables:
- Approved delivery calculation.
- Payment workflow.
- Payment status tracking.

Acceptance criteria:
- Delivery and payment totals are calculated server-side.
- Payment updates are authenticated and verifiable.
- Duplicate provider callbacks are idempotent.
- No payment is marked paid based only on a client-side action.

### Phase 15 — Analytics and audit logs

Tasks:
- Track relevant product views and storefront events.
- Track seller order and sales metrics.
- Build seller analytics scoped to the authenticated seller.
- Build platform analytics for admins.
- Define revenue, completed order, cancellation, and refund calculations.
- Avoid double-counting parent orders and seller orders.
- Build audit log views with filters and pagination.
- Restrict audit logs to authorized roles.

Deliverables:
- Seller analytics dashboard.
- Platform analytics dashboard.
- Audit log management.

Acceptance criteria:
- Seller analytics contain only that seller's data.
- Platform totals use documented definitions.
- Metrics reconcile against underlying orders.
- Sensitive secrets are never written to analytics or audit logs.

### Phase 16 — Security, performance, and reliability

Tasks:
- Review authentication and authorization.
- Test IDOR/resource ownership vulnerabilities.
- Validate and sanitize all external input.
- Add rate limiting to sensitive endpoints.
- Review CORS, CSRF, cookie, and security-header configuration according to deployment architecture.
- Validate file uploads and restrict storage access.
- Review SQL query performance and add indexes based on actual query patterns.
- Add caching only where safe and invalidation is understood.
- Add pagination limits and maximum request sizes.
- Add database connection management.
- Add backups and restore documentation.
- Add structured error reporting and operational logging.
- Review dependency vulnerabilities.

Deliverables:
- Security review.
- Performance review.
- Backup and recovery instructions.
- Production readiness checklist.

Acceptance criteria:
- No known critical authorization bypass remains.
- Critical checkout and inventory tests pass under concurrent requests.
- Large lists are paginated.
- Sensitive data is not exposed in logs or API errors.
- Backup restoration has been tested.

### Phase 17 — End-to-end testing and release

Tasks:
- Test the full customer journey.
- Test the full seller journey.
- Test admin, panel admin, and board manager permissions.
- Test multi-seller checkout and WhatsApp messages.
- Test partial seller confirmation/rejection.
- Test cancellation and inventory release/deduction.
- Test reviews and moderation.
- Test responsive behavior on common viewport sizes.
- Run typecheck, lint, unit tests, integration tests, and production build.
- Prepare production environment variables and database migrations.
- Deploy to staging, run smoke tests, then deploy to production.
- Document rollback and incident procedures.

Deliverables:
- Automated test suite.
- Staging verification.
- Production deployment.
- Release notes and operations guide.

Acceptance criteria:
- Critical customer and seller journeys work end-to-end.
- All role boundaries are tested.
- Production build succeeds.
- Migrations are applied safely.
- Deployment and rollback procedures are documented.

---

## 6. Required user journeys to test

### Customer journey

1. Register and sign in.
2. Browse categories and products.
3. Search, filter, sort, and paginate.
4. Open a product and choose a variant.
5. Add products from at least two sellers to the cart.
6. Change quantities and remove items.
7. Submit checkout with delivery information.
8. Receive one parent order and separate seller orders.
9. Open each seller's WhatsApp conversation and send the prepared message manually.
10. View seller order status changes.
11. Cancel an eligible seller order if allowed.
12. Review an eligible purchased product after completion.
13. Receive and read notifications.

### Seller journey

1. Sign in as a seller.
2. Update store profile and WhatsApp number.
3. Create a product and upload images.
4. Add variants and stock.
5. View only the seller's own orders.
6. Open a seller order and inspect its items.
7. Confirm or reject the order.
8. Update order status through allowed transitions.
9. View product reviews.
10. View seller analytics.
11. Attempt to access another seller's product/order by changing an ID and verify access is denied.

### Admin journey

1. Sign in as admin.
2. Manage users and sellers.
3. Manage categories and products.
4. Review and manage platform orders.
5. Configure cities and delivery rules.
6. Manage coupons and discounts.
7. Manage payment methods.
8. Manage reviews and reports.
9. Review platform analytics.
10. Inspect audit logs.

### Permission boundary tests

- A normal user cannot access seller or admin pages or APIs.
- A seller cannot access another seller's records.
- A panel admin cannot perform an unassigned action.
- A panel admin cannot grant themselves additional permissions.
- A board manager cannot manage sellers or orders.
- A board manager cannot permanently delete reviews.
- A banned or inactive account cannot perform restricted actions.

---

## 7. API and UI implementation standards

### API standards

- Use consistent response shapes and HTTP status codes.
- Validate request bodies, query parameters, and route parameters.
- Use server-side pagination with bounded page sizes.
- Return only fields the caller is authorized to see.
- Avoid exposing stack traces or internal database errors.
- Use idempotency protection for checkout and payment callbacks where needed.
- Document endpoints and authorization requirements.

Example paginated response:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

### UI standards

Every data-driven page should handle:
- Initial loading.
- Empty results.
- Error state and retry where appropriate.
- Pagination.
- Form validation.
- Success feedback.
- Permission-denied state.
- Responsive layout.

Use accessible semantic HTML and avoid relying on color alone to communicate status.

### Image and file handling

- Store uploaded files in a dedicated object/file storage service in production, not in the PostgreSQL database.
- Store file metadata and URLs in PostgreSQL.
- Validate MIME type, extension, and size on the server.
- Generate safe file names.
- Do not trust client-provided file paths.
- Restrict upload permissions to the resource owner.

---

## 8. Business decisions that must be confirmed

Do not silently choose these rules. Present the options and ask for approval before implementing the affected feature.

1. **Seller onboarding:** Can anyone become a seller, or must an admin approve seller applications?
2. **Delivery fee:** Is delivery charged once per customer checkout, or separately for each seller order?
3. **Inventory timing:** Is stock reserved at checkout, deducted when the seller confirms, or handled another way?
4. **Payment methods:** Is the initial release cash on delivery only, manual transfer, or an online provider?
5. **Order cancellation:** Until which seller order status can a customer cancel?
6. **Guest checkout:** Can customers order without creating an account?
7. **Returns and refunds:** Are these part of the first release or a later phase?
8. **Seller commissions:** Does the platform charge sellers a commission? If yes, how is it calculated and settled?
9. **WhatsApp flow:** Is the customer responsible for sending the generated message, or will a WhatsApp Business API integration be used later?
10. **Product variants:** Must every product have at least one variant/default inventory record?
11. **Notifications:** Which channels are required at launch: in-app, email, or WhatsApp?
12. **Review eligibility:** Can a customer review only delivered/completed purchases?
13. **Currencies and taxes:** Which currency, tax rules, and price-display rules apply?
14. **Delivery coverage:** Are cities the only delivery zones, or are neighborhoods/addresses needed?

If a decision blocks a phase, stop that part of the implementation, document the blocker, and continue only with independent tasks.

---

## 9. Suggested initial release scope

Build a reliable core before adding optional complexity.

### MVP

- Authentication and role/permission system.
- Customer storefront and catalog.
- Search, filtering, sorting, and server-side pagination.
- Seller onboarding/activation.
- Seller product, image, variant, and inventory management.
- Cart and multi-seller checkout.
- Parent orders and seller orders.
- Seller-specific WhatsApp message generation.
- Seller order confirmation/rejection and status tracking.
- Customer order history.
- Basic admin management.
- In-app notifications.
- Responsive UI.
- Essential security and automated tests.

### After MVP

- Advanced review moderation and reporting.
- Advanced analytics and dashboards.
- Email/WhatsApp notification providers.
- Online payment integration.
- Returns and refunds.
- Seller commissions and payouts.
- Wishlist and product comparison.
- Recommendations and advanced reporting.

---

## 10. How to execute this plan

Start with **Phase 0 only**.

Do not generate the entire application immediately. First inspect the repository and return:
1. A summary of the current project structure.
2. Existing features that can be reused.
3. Missing foundation pieces.
4. Recommended architecture based on the actual repository.
5. Proposed ORM/query layer and migration tool, with reasons.
6. Business decisions that block implementation.
7. A concrete Phase 1 task list with files to create or modify.

Wait for approval before making large structural changes. After approval, implement Phase 1, verify it, report the results, and proceed phase by phase.

**Primary objective:** deliver a secure, maintainable, production-ready multi-vendor e-commerce platform. Correctness, data integrity, seller isolation, and reliable order handling are more important than implementing features quickly.