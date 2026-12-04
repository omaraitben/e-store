# E-COMMERCE APPLICATION — DATABASE SCHEMA

Database: PostgreSQL

Conventions:
- Primary keys use UUID.
- Timestamps use TIMESTAMPTZ.
- Monetary values use DECIMAL(12,2).
- Flexible product attributes and audit snapshots use JSONB.
- Foreign keys must be indexed where appropriate.

---

# 1. USERS AND AUTHENTICATION

## users
- id: UUID (PK)
- full_name: VARCHAR
- username: VARCHAR (UNIQUE)
- email: VARCHAR (UNIQUE)
- password_hash: VARCHAR
- phone_number: VARCHAR
- is_banned: BOOLEAN (DEFAULT FALSE)
- is_active: BOOLEAN (DEFAULT TRUE)
- email_verified_at: TIMESTAMPTZ (NULL)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

## roles
- id: UUID (PK)
- name: VARCHAR (UNIQUE)
- description: TEXT
- created_at: TIMESTAMPTZ

Initial roles:
- user
- seller
- admin
- panel_admin
- board_manager

## user_roles
- id: UUID (PK)
- user_id: UUID (FK -> users.id)
- role_id: UUID (FK -> roles.id)
- assigned_by: UUID (FK -> users.id, NULL)
- created_at: TIMESTAMPTZ
- UNIQUE(user_id, role_id)

## permissions
- id: UUID (PK)
- name: VARCHAR (UNIQUE)
- description: TEXT

Examples:
- products.create
- products.update
- products.delete
- products.view
- orders.view
- orders.confirm
- orders.reject
- orders.update_status
- users.ban
- sellers.manage
- reviews.moderate
- analytics.view
- audit_logs.view

## role_permissions
- id: UUID (PK)
- role_id: UUID (FK -> roles.id)
- permission_id: UUID (FK -> permissions.id)
- UNIQUE(role_id, permission_id)

## user_addresses
- id: UUID (PK)
- user_id: UUID (FK -> users.id)
- city_id: UUID (FK -> cities.id)
- full_name: VARCHAR
- phone_number: VARCHAR
- address: TEXT
- additional_information: TEXT
- is_default: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

---

# 2. SELLERS AND STORES

## sellers
- id: UUID (PK)
- user_id: UUID (FK -> users.id, UNIQUE)
- store_name: VARCHAR
- store_description: TEXT
- logo_url: TEXT (NULL)
- whatsapp_number: VARCHAR
- whatsapp_enabled: BOOLEAN (DEFAULT TRUE)
- is_active: BOOLEAN (DEFAULT TRUE)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

Rules:
- A seller account belongs to one user.
- A user must have the seller role to manage a seller account.
- WhatsApp number should use international format.
- Sellers can manage only their own store.

---

# 3. PRODUCTS

## products
- id: UUID (PK)
- seller_id: UUID (FK -> sellers.id)
- name: VARCHAR
- slug: VARCHAR (UNIQUE)
- description: TEXT
- base_price: DECIMAL(12,2)
- is_active: BOOLEAN
- is_featured: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
- deleted_at: TIMESTAMPTZ (NULL)

## product_images
- id: UUID (PK)
- product_id: UUID (FK -> products.id)
- image_url: TEXT
- position: INTEGER
- is_primary: BOOLEAN
- created_at: TIMESTAMPTZ

## product_variants
- id: UUID (PK)
- product_id: UUID (FK -> products.id)
- sku: VARCHAR (UNIQUE)
- attributes: JSONB
- price_override: DECIMAL(12,2) (NULL)
- stock_quantity: INTEGER
- is_active: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

Example attributes:
{"size": "L", "color": "Black"}

Rules:
- A product belongs to exactly one seller.
- A product can have multiple images and variants.
- A variant can override the product base price.
- Stock belongs to the variant.
- Validate stock quantities to prevent negative values.

---

# 4. CATEGORIES

## categories
- id: UUID (PK)
- name: VARCHAR
- slug: VARCHAR (UNIQUE)
- description: TEXT
- parent_id: UUID (FK -> categories.id, NULL)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

## product_categories
- id: UUID (PK)
- product_id: UUID (FK -> products.id)
- category_id: UUID (FK -> categories.id)
- UNIQUE(product_id, category_id)

A product can belong to multiple categories.

---

# 5. CITIES AND DELIVERY

## cities
- id: UUID (PK)
- name: VARCHAR
- delivery_fee: DECIMAL(12,2)
- is_active: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

Delivery policy:
- Decide whether delivery is charged once per checkout or separately for each seller.
- Store the calculated delivery amount in the order snapshots.
- Never recalculate historical delivery fees using the current city fee.

---

# 6. CARTS

## carts
- id: UUID (PK)
- user_id: UUID (FK -> users.id, UNIQUE)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

## cart_items
- id: UUID (PK)
- cart_id: UUID (FK -> carts.id)
- product_id: UUID (FK -> products.id)
- variant_id: UUID (FK -> product_variants.id, NULL)
- quantity: INTEGER
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
- UNIQUE(cart_id, product_id, variant_id)

Rules:
- Validate that the selected variant belongs to the selected product.
- Validate stock and price again during checkout.
- A guest cart can be supported later using a session identifier.

---

# 7. MAIN ORDERS

## orders
Represents the customer's complete checkout.

- id: UUID (PK)
- order_reference: VARCHAR (UNIQUE)
- user_id: UUID (FK -> users.id, NULL)
- customer_name: VARCHAR
- customer_phone: VARCHAR
- city_id: UUID (FK -> cities.id, NULL)
- city_name_snapshot: VARCHAR
- delivery_address_snapshot: TEXT
- customer_note: TEXT (NULL)
- subtotal: DECIMAL(12,2)
- delivery_fee: DECIMAL(12,2)
- discount_amount: DECIMAL(12,2)
- total: DECIMAL(12,2)
- status: VARCHAR
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

Main order statuses:
- pending
- partially_confirmed
- confirmed
- partially_rejected
- processing
- partially_shipped
- shipped
- completed
- cancelled

The main order represents the entire customer checkout.
Its status is derived from its seller orders.

---

# 8. SELLER ORDERS

## seller_orders
Represents the part of a main order assigned to one seller.

- id: UUID (PK)
- order_id: UUID (FK -> orders.id)
- seller_id: UUID (FK -> sellers.id)
- order_reference: VARCHAR (UNIQUE)
- status: VARCHAR
- subtotal: DECIMAL(12,2)
- delivery_fee: DECIMAL(12,2)
- discount_amount: DECIMAL(12,2)
- total: DECIMAL(12,2)
- seller_whatsapp_snapshot: VARCHAR
- whatsapp_message_generated: BOOLEAN
- whatsapp_initiated_at: TIMESTAMPTZ (NULL)
- seller_confirmed_at: TIMESTAMPTZ (NULL)
- rejected_reason: TEXT (NULL)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
- UNIQUE(order_id, seller_id)

Seller order statuses:
- pending
- confirmed
- rejected
- processing
- shipped
- delivered
- cancelled

Rules:
- Each seller order belongs to exactly one seller.
- A seller can access only seller_orders where seller_id matches their seller account.
- One main order can contain multiple seller orders.
- Store the WhatsApp number snapshot so historical orders retain the original seller contact.
- Store the generated WhatsApp message or its snapshot if you need to reproduce exactly what the customer saw.

## seller_order_items
- id: UUID (PK)
- seller_order_id: UUID (FK -> seller_orders.id)
- product_id: UUID (FK -> products.id, NULL)
- variant_id: UUID (FK -> product_variants.id, NULL)
- product_name_snapshot: VARCHAR
- sku_snapshot: VARCHAR (NULL)
- variant_attributes_snapshot: JSONB
- quantity: INTEGER
- unit_price: DECIMAL(12,2)
- subtotal: DECIMAL(12,2)
- created_at: TIMESTAMPTZ

Rules:
- Product and variant references may be NULL if the original product is deleted.
- Snapshots preserve historical order information.
- Quantity must be greater than zero.
- Subtotal must equal quantity multiplied by unit price.

---

# 9. ORDER STATUS HISTORY

## order_status_history
- id: UUID (PK)
- order_id: UUID (FK -> orders.id, NULL)
- seller_order_id: UUID (FK -> seller_orders.id, NULL)
- old_status: VARCHAR (NULL)
- new_status: VARCHAR
- changed_by: UUID (FK -> users.id, NULL)
- reason: TEXT (NULL)
- created_at: TIMESTAMPTZ

Rules:
- Each history record must reference either a main order or a seller order.
- Record every status transition.
- Validate allowed status transitions in the backend.

---

# 10. PAYMENT METHODS AND PAYMENTS

## payment_methods
- id: UUID (PK)
- name: VARCHAR
- description: TEXT
- is_active: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

## payments
- id: UUID (PK)
- order_id: UUID (FK -> orders.id)
- payment_method_id: UUID (FK -> payment_methods.id)
- amount: DECIMAL(12,2)
- status: VARCHAR
- transaction_reference: VARCHAR (NULL)
- paid_at: TIMESTAMPTZ (NULL)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

Payment statuses:
- pending
- paid
- failed
- refunded
- partially_refunded

Initially, WhatsApp ordering does not create a successful payment record.
Cash on delivery or other payment methods can be added later.

---

# 11. PRODUCT DISCOUNTS

## product_discounts
- id: UUID (PK)
- product_id: UUID (FK -> products.id)
- discount_type: VARCHAR
- amount: DECIMAL(12,2)
- starts_at: TIMESTAMPTZ (NULL)
- expires_at: TIMESTAMPTZ (NULL)
- is_active: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

Discount types:
- percentage
- fixed

---

# 12. COUPONS

## coupons
- id: UUID (PK)
- code: VARCHAR (UNIQUE)
- discount_type: VARCHAR
- discount_amount: DECIMAL(12,2)
- min_order_amount: DECIMAL(12,2)
- max_discount_amount: DECIMAL(12,2) (NULL)
- usage_limit: INTEGER (NULL)
- per_user_limit: INTEGER (NULL)
- starts_at: TIMESTAMPTZ
- expires_at: TIMESTAMPTZ
- is_active: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

## coupon_usages
- id: UUID (PK)
- coupon_id: UUID (FK -> coupons.id)
- user_id: UUID (FK -> users.id)
- order_id: UUID (FK -> orders.id)
- discount_applied: DECIMAL(12,2)
- used_at: TIMESTAMPTZ
- UNIQUE(coupon_id, order_id)

---

# 13. INVENTORY MANAGEMENT

## inventory_movements
- id: UUID (PK)
- variant_id: UUID (FK -> product_variants.id)
- seller_id: UUID (FK -> sellers.id)
- seller_order_id: UUID (FK -> seller_orders.id, NULL)
- movement_type: VARCHAR
- quantity: INTEGER
- previous_stock: INTEGER
- new_stock: INTEGER
- reason: TEXT (NULL)
- performed_by: UUID (FK -> users.id, NULL)
- created_at: TIMESTAMPTZ

Movement types:
- stock_added
- stock_removed
- reserved
- released
- sold
- adjustment

Rules:
- Record every stock change.
- Never allow negative stock.
- Use transactions and row-level locking during reservation.
- Keep a consistent reservation and deduction policy.

---

# 14. REVIEWS

## reviews
- id: UUID (PK)
- user_id: UUID (FK -> users.id)
- product_id: UUID (FK -> products.id)
- order_item_id: UUID (FK -> seller_order_items.id)
- rating: INTEGER
- title: VARCHAR (NULL)
- comment: TEXT
- status: VARCHAR
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ

Review statuses:
- pending
- approved
- rejected
- hidden

Rules:
- Rating must be between 1 and 5.
- Only eligible completed purchases can be reviewed.
- One review per order item.
- Only approved reviews are publicly visible.
- Sellers can view reviews for their own products but cannot moderate them.

## review_images
- id: UUID (PK)
- review_id: UUID (FK -> reviews.id)
- image_url: TEXT
- position: INTEGER
- created_at: TIMESTAMPTZ

## review_reports
- id: UUID (PK)
- review_id: UUID (FK -> reviews.id)
- reported_by: UUID (FK -> users.id)
- reason: TEXT
- status: VARCHAR
- resolved_by: UUID (FK -> users.id, NULL)
- resolved_at: TIMESTAMPTZ (NULL)
- created_at: TIMESTAMPTZ

Report statuses:
- pending
- reviewed
- dismissed

## review_moderation_actions
- id: UUID (PK)
- review_id: UUID (FK -> reviews.id)
- moderator_id: UUID (FK -> users.id)
- action: VARCHAR
- old_status: VARCHAR
- new_status: VARCHAR
- reason: TEXT (NULL)
- created_at: TIMESTAMPTZ

---

# 15. NOTIFICATIONS

## notifications
- id: UUID (PK)
- user_id: UUID (FK -> users.id)
- title: VARCHAR
- message: TEXT
- notification_type: VARCHAR
- related_entity_type: VARCHAR (NULL)
- related_entity_id: UUID (NULL)
- is_read: BOOLEAN
- read_at: TIMESTAMPTZ (NULL)
- created_at: TIMESTAMPTZ

Notification types:
- order_created
- order_confirmed
- order_rejected
- order_shipped
- order_delivered
- order_cancelled
- new_review
- review_approved
- review_rejected
- low_stock
- promotion
- system

## notification_preferences
- id: UUID (PK)
- user_id: UUID (FK -> users.id)
- notification_type: VARCHAR
- in_app_enabled: BOOLEAN
- email_enabled: BOOLEAN
- whatsapp_enabled: BOOLEAN
- updated_at: TIMESTAMPTZ
- UNIQUE(user_id, notification_type)

---

# 16. AUDIT LOGS

## audit_logs
- id: UUID (PK)
- user_id: UUID (FK -> users.id, NULL)
- action: VARCHAR
- entity_type: VARCHAR
- entity_id: UUID (NULL)
- old_values: JSONB (NULL)
- new_values: JSONB (NULL)
- ip_address: INET (NULL)
- user_agent: TEXT (NULL)
- created_at: TIMESTAMPTZ

Examples:
- user_banned
- seller_created
- product_updated
- order_confirmed
- order_rejected
- review_approved
- coupon_updated
- permission_changed

Never store passwords, access tokens, or payment secrets in audit logs.

---

# 17. ANALYTICS

## analytics_events
- id: UUID (PK)
- user_id: UUID (FK -> users.id, NULL)
- session_id: VARCHAR (NULL)
- event_type: VARCHAR
- entity_type: VARCHAR (NULL)
- entity_id: UUID (NULL)
- seller_id: UUID (FK -> sellers.id, NULL)
- metadata: JSONB (NULL)
- created_at: TIMESTAMPTZ

Event types:
- page_view
- product_view
- product_search
- add_to_cart
- remove_from_cart
- checkout_started
- order_created
- order_completed
- order_cancelled
- coupon_applied

## daily_analytics
- id: UUID (PK)
- date: DATE
- seller_id: UUID (FK -> sellers.id, NULL)
- total_visitors: BIGINT
- total_page_views: BIGINT
- total_product_views: BIGINT
- total_orders: BIGINT
- completed_orders: BIGINT
- cancelled_orders: BIGINT
- total_revenue: DECIMAL(14,2)
- total_products_sold: BIGINT
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
- UNIQUE(date, seller_id)

Rules:
- A NULL seller_id represents platform-wide analytics.
- A non-NULL seller_id represents analytics for one seller.
- Avoid counting both parent orders and seller orders as separate customer purchases.
- Define revenue consistently, such as completed seller-order totals excluding refunded amounts.

---

# 18. IMPORTANT RELATIONSHIPS

users
  ├── user_roles
  ├── user_addresses
  ├── carts
  ├── orders
  ├── reviews
  ├── notifications
  └── audit_logs

roles
  └── role_permissions

permissions
  └── role_permissions

users
  └── sellers
       ├── products
       │    ├── product_images
       │    ├── product_variants
       │    └── product_categories
       ├── seller_orders
       │    └── seller_order_items
       └── inventory_movements

orders
  ├── seller_orders
  │    ├── seller_order_items
  │    └── order_status_history
  ├── payments
  └── coupon_usages

products
  ├── product_images
  ├── product_variants
  ├── product_categories
  └── reviews

reviews
  ├── review_images
  ├── review_reports
  └── review_moderation_actions

analytics_events
daily_analytics

---

# 19. IMPORTANT DATABASE CONSTRAINTS AND INDEXES

## Constraints
- All monetary amounts must be non-negative.
- Product and variant stock must be non-negative.
- Review rating must be between 1 and 5.
- Order item quantity must be greater than zero.
- Product variant must belong to the selected product.
- Seller order items must belong to products owned by that seller.
- Each seller order must belong to exactly one seller.
- Each order can have only one seller order per seller.
- Each user can have only one cart if using a single active cart.
- Each user can have only one seller account if using the current seller model.
- Each review must reference a valid eligible order item.

## Recommended indexes
- users(username)
- users(email)
- products(seller_id)
- products(is_active)
- products(slug)
- product_variants(product_id)
- product_variants(sku)
- product_categories(category_id)
- orders(user_id)
- orders(order_reference)
- orders(status)
- seller_orders(seller_id, status)
- seller_orders(order_id)
- seller_orders(order_reference)
- seller_order_items(seller_order_id)
- order_status_history(order_id)
- order_status_history(seller_order_id)
- reviews(product_id, status)
- reviews(user_id)
- notifications(user_id, is_read)
- audit_logs(user_id, created_at)
- analytics_events(event_type, created_at)
- analytics_events(seller_id, created_at)

---

# 20. IMPORTANT IMPLEMENTATION NOTES

1. Use database transactions for checkout, seller-order creation, and inventory reservations.
2. Use SELECT ... FOR UPDATE or an equivalent atomic stock update to prevent overselling.
3. Validate seller ownership in the backend on every seller-specific request.
4. Do not trust seller_id, prices, totals, or permissions sent by the frontend.
5. Preserve product, variant, address, WhatsApp number, and price snapshots in historical orders.
6. Use soft deletion for products referenced by historical orders.
7. Use a consistent order status transition policy.
8. Store order references that are unique and difficult to guess.
9. Use pagination for products, orders, reviews, and audit logs.
10. Keep analytics queries isolated from customer-facing transactional queries where practical.
11. Use database-level constraints for important invariants, not just application validation.
12. Use a consistent delivery-fee policy for multi-seller orders.
13. If payments are collected once per checkout, associate payment records with the main order. If sellers collect payments separately, redesign payment ownership accordingly.
14. If guest checkout is supported, keep orders.user_id nullable and preserve customer details as snapshots.
15. Add explicit indexes for foreign keys and common filtering patterns.