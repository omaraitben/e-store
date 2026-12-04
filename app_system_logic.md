# E-COMMERCE APPLICATION — COMPLETE SYSTEM LOGIC

## 1. USER ROLES AND PERMISSIONS

### 1.1 User
- Register and sign in.
- Browse products and categories.
- Search and filter products.
- Manage personal profile and addresses.
- Add and remove cart items.
- Place orders.
- Track personal orders.
- Cancel eligible orders before shipping.
- View order history.
- Submit product reviews.
- Manage personal notifications.

### 1.2 Seller
Each seller has their own store and WhatsApp number.

Seller permissions:
- Manage their own products.
- Add, edit, and delete their own products.
- Manage product images and variants.
- Manage their own inventory.
- View their own orders.
- Confirm or reject incoming orders.
- Update their own order statuses.
- View their own sales analytics.
- Manage their own store information.
- Update their own WhatsApp number.
- View reviews for their own products.
- Respond to reviews if this feature is enabled.
- Receive notifications about new orders and low stock.

Restrictions:
- Cannot access another seller's products or orders.
- Cannot manage other sellers.
- Cannot manage platform users.
- Cannot access global analytics.
- Cannot modify platform settings.
- Cannot create or remove admins.

### 1.3 Admin
Admin has platform-wide permissions.

- Manage users.
- Ban and unban users.
- Create and manage sellers.
- Manage admin-panel accounts and permitted roles.
- Manage all products and categories.
- Manage all orders.
- Manage payment methods.
- Manage cities and delivery fees.
- Manage discounts and coupons.
- Manage reviews and reports.
- Manage notifications.
- View global analytics.
- View audit logs.
- Manage platform settings.

### 1.4 Panel Admin
- Manage permitted admin-panel operations.
- Manage assigned administrative tasks.
- Cannot create or remove admins.
- Cannot modify system-level permissions.
- Cannot access operations outside assigned permissions.

### 1.5 Board Manager
Responsible for review moderation.

- View and search reviews.
- Filter reviews by status, rating, product, and date.
- Approve reviews.
- Reject reviews.
- Hide or restore reviews.
- View and resolve review reports.
- Add moderation notes.

Restrictions:
- Cannot permanently delete reviews.
- Cannot manage users, sellers, products, or orders.
- Cannot modify platform settings.

IMPORTANT:
All permissions must be verified by the backend.
The frontend must never be the only security layer.

---

# 2. AUTHENTICATION AND USER MANAGEMENT

## 2.1 Registration
1. User enters name, username, email, and password.
2. Backend validates all fields.
3. Check whether username and email already exist.
4. Hash the password securely.
5. Create the user account.
6. Assign the default user role.
7. Create default notification preferences.
8. Return authentication credentials.

## 2.2 Login
1. User submits username/email and password.
2. Backend validates credentials.
3. Check whether the account is banned or disabled.
4. Generate an authentication token or session.
5. Return user information and permitted roles.

## 2.3 Account management
Users can:
- Update profile information.
- Change password.
- Reset forgotten password.
- Manage addresses.
- Sign out.
- View account activity.

Admin can:
- Search users.
- View user details.
- Ban or unban users.
- Change permitted roles.
- View relevant account activity.

Security:
- Rate-limit authentication endpoints.
- Never store plain-text passwords.
- Validate permissions on every protected endpoint.
- Record important administrative actions in audit logs.

---

# 3. CUSTOMER SHOPPING EXPERIENCE

## 3.1 Homepage
Display:
- Featured products.
- Latest products.
- Popular products.
- Discounted products.
- Categories.
- Search bar.
- Product recommendations.

## 3.2 Product search
Users can search by:
- Product name.
- Description.
- Category.
- Seller/store name.

Filters:
- Category.
- Minimum and maximum price.
- Availability.
- Discount.
- Size.
- Color.
- Other product attributes.

Sorting:
- Price ascending.
- Price descending.
- Newest.
- Most popular.

Use pagination to avoid loading every product.

## 3.3 Product details
Display:
- Product name.
- Description.
- Images.
- Price.
- Discounted price.
- Available variants.
- Available stock.
- Seller/store information.
- Product reviews.
- Average rating.
- Related products.

The user selects the required variant and quantity before adding the product to the cart.

---

# 4. CART MANAGEMENT

Users can:
- Add products.
- Remove products.
- Change quantities.
- Select product variants.
- View subtotal.
- Apply coupon codes.

Backend responsibilities:
1. Verify that products exist.
2. Verify that products are active.
3. Verify that variants belong to the selected products.
4. Verify available stock.
5. Calculate prices using database values.
6. Validate coupon conditions.
7. Calculate discounts.
8. Calculate the final amount.

Never trust prices or totals sent by the frontend.

---

# 5. MULTI-SELLER ORDER SYSTEM

A customer may purchase products from multiple sellers in one checkout.

The system must separate the customer's checkout into individual seller orders.

## 5.1 Order structure

Use three main entities:

- orders: Main customer checkout.
- seller_orders: Individual orders belonging to each seller.
- seller_order_items: Products belonging to each seller order.

Example:

Customer purchases:
- T-shirt from Seller A.
- Shoes from Seller B.
- Watch from Seller A.

The system creates:

Main Order:
- One customer order.

Seller Order A:
- T-shirt.
- Watch.

Seller Order B:
- Shoes.

Each seller receives only their own order information.

## 5.2 Checkout process

1. Customer confirms checkout.
2. Backend validates customer information.
3. Backend retrieves product prices from the database.
4. Backend validates product variants and stock.
5. Backend groups products by seller.
6. Backend calculates each seller's subtotal.
7. Backend calculates discounts and delivery fees.
8. Backend creates the main order.
9. Backend creates one seller order per seller.
10. Backend creates the corresponding seller order items.
11. Backend records product and price snapshots.
12. Backend reserves or deducts inventory according to the inventory policy.
13. Backend generates unique order references.
14. Backend generates a WhatsApp message for each seller.
15. Customer receives a summary with one contact button per seller.

All order creation and inventory operations must be atomic.

If an operation fails, the transaction must roll back.

## 5.3 Order statuses

Seller order statuses:

- pending
- confirmed
- rejected
- processing
- shipped
- delivered
- cancelled

Possible transitions:

pending -> confirmed
pending -> rejected
pending -> cancelled
confirmed -> processing
confirmed -> cancelled
processing -> shipped
processing -> cancelled (subject to cancellation policy)
shipped -> delivered

A seller cannot mark an order as delivered before it has been shipped.

Every status change must be recorded in order_status_history.

The customer can cancel eligible orders before shipping starts.

Once shipped, the customer must use a return/refund process rather than ordinary cancellation.

## 5.4 Main order status

The main order status should reflect the status of its seller orders.

Possible aggregate statuses:

- pending
- partially_confirmed
- confirmed
- partially_rejected
- processing
- partially_shipped
- shipped
- completed
- cancelled

The backend should calculate the aggregate status from the seller orders rather than trusting the frontend.

## 5.5 Seller order management

Every seller has an order dashboard.

Seller can:
- View incoming orders.
- View order details.
- Confirm orders.
- Reject orders with a reason.
- Start processing.
- Mark orders as shipped.
- Mark orders as delivered when appropriate.
- View previous orders.
- Filter by status and date.
- Search by order reference.

IMPORTANT:
When a seller requests an order, backend must verify:

seller_orders.seller_id == authenticated_seller.id

Never trust a seller ID supplied by the frontend.

---

# 6. SELLER WHATSAPP ORDERING

Each seller has a WhatsApp number stored in the sellers table.

## 6.1 Seller configuration
Seller can:
- Add a WhatsApp number.
- Update the number.
- Validate the number format.
- Enable or disable WhatsApp ordering.

Use an international phone-number format.

## 6.2 Customer ordering process

1. Customer completes checkout.
2. Backend creates the main order and seller orders.
3. Backend generates a unique reference for every seller order.
4. Backend builds a message for each seller.
5. Customer sees a separate WhatsApp button for each seller.
6. Customer clicks the button.
7. WhatsApp opens with the corresponding seller number and prefilled order message.
8. Customer sends the message manually.
9. Seller reviews the order.
10. Seller confirms or rejects it through the application.

Example message:

Hello, I would like to confirm my order.

Order Reference: ORD-10025

Products:
- T-shirt, Size L, Quantity: 2
- Watch, Quantity: 1

Subtotal: 500 MAD
Delivery: 30 MAD
Total: 530 MAD

Customer:
Name: Customer Name
Phone: Customer Phone
Address: Customer Address

IMPORTANT:
- Each seller receives only their own products.
- Each seller receives their own seller order reference.
- Do not automatically open multiple WhatsApp windows.
- Show one WhatsApp button per seller.
- Opening WhatsApp does not prove that a message was sent.
- WhatsApp does not automatically confirm the order.
- Seller confirmation must happen inside the application.

---

# 7. PRODUCT MANAGEMENT

## 7.1 Seller product management

Seller can:
- Create products.
- Edit products.
- Delete or deactivate products.
- Upload product images.
- Manage product variants.
- Update prices.
- Update stock.
- Manage product descriptions.

Seller can only manage products belonging to their store.

## 7.2 Product preview

When creating or editing a product:

1. Seller enters product information.
2. Seller uploads images.
3. Frontend displays a live preview.
4. Preview uses the same product component as the customer-facing store.
5. Seller checks image quality, layout, variants, and prices.
6. Seller saves the product.
7. Backend validates and stores the information.

Use the same frontend component for product preview and the public product page to avoid inconsistencies.

## 7.3 Admin product management

Admin can:
- View all products.
- Create products.
- Edit any product.
- Deactivate products.
- Delete products according to historical-order constraints.
- Manage categories.
- Manage product visibility.

---

# 8. INVENTORY MANAGEMENT

Every product variant has its own stock quantity.

When an order is created:
1. Verify available stock.
2. Reserve the requested quantity.
3. Prevent concurrent checkouts from overselling stock.
4. Record the inventory movement.

When an order is cancelled or rejected:
1. Restore reserved stock.
2. Record the inventory movement.
3. Notify the seller.

When an order is shipped:
- Finalize the stock deduction if using a reservation-based approach.

Choose one consistent inventory policy and apply it to all order transitions.

Maintain inventory_movements to track:
- Stock additions.
- Stock reductions.
- Reservations.
- Releases.
- Manual corrections.
- Reasons.
- Responsible user.

---

# 9. REVIEWS AND MODERATION

## 9.1 Customer reviews

Customers can:
- Rate products from 1 to 5.
- Write comments.
- Add review images.
- Report inappropriate reviews.

Only customers with eligible completed purchases can review products.

Prevent duplicate reviews for the same order item.

## 9.2 Review moderation

New reviews start with pending status.

Review statuses:
- pending
- approved
- rejected
- hidden

Only approved reviews appear publicly.

Admin and Board Manager can moderate reviews according to their permissions.

Every moderation action must record:
- Moderator ID.
- Review ID.
- Action.
- Reason.
- Previous status.
- New status.
- Timestamp.

Sellers can view reviews for their own products but cannot approve or reject them.

---

# 10. NOTIFICATIONS

The system supports in-app notifications.

## Customer notifications
- Order created.
- Seller confirmed order.
- Seller rejected order.
- Order processing started.
- Order shipped.
- Order delivered.
- Order cancelled.
- Review approved or rejected.
- Promotional notifications.

## Seller notifications
- New order received.
- Order cancelled.
- New product review.
- Low stock warning.
- Product moderation status changed.

## Admin notifications
- New seller registration.
- New user reports.
- Low platform inventory alerts.
- New review reports.
- Important platform events.

Notifications must support:
- Read/unread status.
- Mark as read.
- Mark all as read.
- Related entity references.
- Notification preferences.

Do not expose private notifications to other users.

---

# 11. ANALYTICS AND DASHBOARDS

## 11.1 Customer analytics
Customers can view:
- Total orders.
- Pending orders.
- Completed orders.
- Cancelled orders.
- Purchase history.

## 11.2 Seller analytics

Each seller can view only their own statistics:

- Total orders.
- Pending orders.
- Confirmed orders.
- Rejected orders.
- Completed orders.
- Total sales.
- Revenue over time.
- Best-selling products.
- Product stock levels.
- Average product rating.

Seller analytics must be filtered by the authenticated seller.

## 11.3 Admin analytics

Admin can view platform-wide statistics:

- Total users.
- Total sellers.
- Total products.
- Total orders.
- Completed orders.
- Cancelled orders.
- Total revenue.
- Sales over time.
- Best-selling products.
- Top-performing sellers.
- Popular categories.
- Customer activity.
- Coupon usage.
- Review statistics.

Use analytics_events to record relevant events.

Use daily_analytics for aggregated reports when appropriate.

Analytics must distinguish between order totals and actual completed sales.

---

# 12. COUPONS AND DISCOUNTS

Admin can:
- Create coupons.
- Edit coupons.
- Deactivate coupons.
- Set expiration dates.
- Set minimum purchase amounts.
- Set maximum discount amounts.
- Limit coupon usage.
- Define percentage or fixed discounts.

At checkout:
1. Validate coupon code.
2. Check expiration.
3. Check minimum purchase amount.
4. Check usage limits.
5. Check applicable products or sellers.
6. Calculate discount on the backend.
7. Record coupon usage.

Prevent users from exceeding coupon usage limits through concurrent requests.

---

# 13. DELIVERY MANAGEMENT

Admin can:
- Add cities.
- Edit cities.
- Set delivery fees.
- Deactivate cities.

At checkout:
1. Customer selects a city.
2. Backend retrieves the delivery fee.
3. Backend calculates the final amount.

For multi-seller orders, define whether delivery is:
- Charged once for the entire customer checkout.
- Charged separately for each seller order.

The system must use one explicit policy and show the breakdown clearly.

Store delivery fee and address snapshots in the order so historical orders do not change when delivery settings are updated.

---

# 14. PAYMENT MANAGEMENT

Initially, the application does not process online payments.

Customers place orders and contact sellers through WhatsApp.

Admin can:
- Manage available payment methods.
- Enable or disable payment methods.
- Configure payment instructions.

Possible future payment methods:
- Cash on delivery.
- Bank transfer.
- Online payment gateway.

When online payments are introduced, integrate payment status and transaction references into the order workflow.

Do not treat a WhatsApp message as proof of payment.

---

# 15. AUDIT LOGS

Record important actions performed by users and administrators.

Examples:
- User banned or unbanned.
- Seller created or deactivated.
- Product created or modified.
- Product deleted or deactivated.
- Order confirmed or rejected.
- Order status changed.
- Review approved or rejected.
- Coupon created or modified.
- Delivery fee changed.
- Permission changed.

Each audit record should contain:
- Actor ID.
- Action.
- Entity type.
- Entity ID.
- Previous values.
- New values.
- IP address where appropriate.
- User agent where appropriate.
- Timestamp.

Audit logs must not contain passwords, authentication tokens, or payment secrets.

---

# 16. SECURITY AND DATA INTEGRITY

- Hash passwords securely.
- Validate all incoming data.
- Use backend authorization.
- Prevent SQL injection through parameterized queries.
- Rate-limit sensitive endpoints.
- Validate file uploads and image types.
- Restrict image sizes.
- Prevent unauthorized file access.
- Use transactions for checkout.
- Prevent stock overselling.
- Prevent duplicate order creation.
- Protect seller-specific resources.
- Prevent customers from viewing other customers' orders.
- Keep historical order snapshots.
- Record sensitive administrative actions.

Most important authorization rules:

1. Customer accesses only their own cart, profile, addresses, and orders.
2. Seller accesses only their own store, products, inventory, and seller orders.
3. Admin can access all platform resources.
4. Board Manager accesses review moderation resources only.
5. Panel Admin accesses only explicitly assigned permissions.

---

# 17. PERFORMANCE AND SCALABILITY

- Paginate products and orders.
- Add indexes to frequently queried columns.
- Optimize database queries.
- Avoid N+1 queries.
- Cache public product and category data where appropriate.
- Optimize and resize uploaded images.
- Use background jobs for notifications and analytics aggregation.
- Use database transactions for checkout and inventory.
- Avoid loading large analytics datasets directly.
- Monitor slow queries and application errors.

---

# 18. FUTURE FEATURES

Possible future additions:

- Wishlist.
- Product comparison.
- Multi-language support.
- Seller commissions.
- Seller payouts.
- Return and refund management.
- Loyalty points.
- Abandoned cart notifications.
- Automated WhatsApp Business API integration.
- Advanced seller reports.
- Product recommendations.
- Multiple delivery providers.
- Customer support chat.
- Seller verification.

---

# 19. CORE ARCHITECTURAL RULES

1. One user can have multiple roles only if explicitly permitted.
2. A seller role represents a seller account with a corresponding store.
3. Every product belongs to a seller.
4. Every seller order belongs to exactly one seller.
5. A main order can contain multiple seller orders.
6. Every seller can manage only their own seller orders.
7. Every seller can manage only their own products and inventory.
8. Admin has platform-wide access.
9. WhatsApp is a communication channel, not the source of order truth.
10. Backend owns price calculations, stock validation, order creation, and permissions.
11. Historical orders must preserve the product, price, address, and delivery information used at checkout.
12. Every important order status change must be recorded.
13. Every important administrative or moderation action must be audited.
14. Analytics must respect role-based data access.
15. Checkout and inventory changes must be transaction-safe.