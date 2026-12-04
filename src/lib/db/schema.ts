import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  inet,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const money = (name: string) => numeric(name, { precision: 12, scale: 2 });
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

/* ------------------------------------------------------------------------- */
/* Identity and access                                                       */
/* ------------------------------------------------------------------------- */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    username: varchar("username", { length: 60 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    phoneNumber: varchar("phone_number", { length: 30 }),
    isBanned: boolean("is_banned").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("users_username_unique").on(table.username),
    uniqueIndex("users_email_unique").on(table.email),
    index("users_username_idx").on(table.username),
    index("users_email_idx").on(table.email),
  ],
);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 40 }).notNull(),
    description: text("description"),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("roles_name_unique").on(table.name)],
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "restrict" }),
    assignedBy: uuid("assigned_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("user_roles_user_role_unique").on(table.userId, table.roleId),
    index("user_roles_user_idx").on(table.userId),
  ],
);

export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
  },
  (table) => [uniqueIndex("permissions_name_unique").on(table.name)],
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("role_permissions_unique").on(table.roleId, table.permissionId),
    index("role_permissions_role_idx").on(table.roleId),
  ],
);

export const cities = pgTable(
  "cities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    deliveryFee: money("delivery_fee").notNull().default("0"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("cities_name_unique").on(table.name),
    check("cities_delivery_fee_nonnegative", sql`${table.deliveryFee} >= 0`),
  ],
);

export const userAddresses = pgTable(
  "user_addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cityId: uuid("city_id").references(() => cities.id, {
      onDelete: "set null",
    }),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    phoneNumber: varchar("phone_number", { length: 30 }).notNull(),
    address: text("address").notNull(),
    additionalInformation: text("additional_information"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("user_addresses_user_idx").on(table.userId)],
);

export const userSessions = pgTable(
  "user_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    userAgent: text("user_agent"),
    ipAddress: inet("ip_address"),
    createdAt: createdAt(),
  },
  (table) => [index("user_sessions_user_idx").on(table.userId)],
);

/* ------------------------------------------------------------------------- */
/* Sellers and catalog                                                       */
/* ------------------------------------------------------------------------- */

export const sellers = pgTable(
  "sellers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    storeName: varchar("store_name", { length: 160 }).notNull(),
    storeDescription: text("store_description"),
    logoUrl: text("logo_url"),
    whatsappNumber: varchar("whatsapp_number", { length: 30 }).notNull(),
    whatsappEnabled: boolean("whatsapp_enabled").notNull().default(true),
    isActive: boolean("is_active").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("sellers_user_unique").on(table.userId),
    uniqueIndex("sellers_store_name_unique").on(table.storeName),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 140 }).notNull(),
    description: text("description"),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("categories_slug_unique").on(table.slug),
    index("categories_parent_idx").on(table.parentId),
  ],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    description: text("description").notNull().default(""),
    basePrice: money("base_price").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("products_slug_unique").on(table.slug),
    index("products_seller_idx").on(table.sellerId),
    index("products_active_idx").on(table.isActive),
    index("products_featured_idx").on(table.isFeatured),
    check("products_base_price_nonnegative", sql`${table.basePrice} >= 0`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    position: integer("position").notNull().default(0),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [index("product_images_product_idx").on(table.productId)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: varchar("sku", { length: 100 }).notNull(),
    attributes: jsonb("attributes").notNull().default({}),
    priceOverride: money("price_override"),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("product_variants_sku_unique").on(table.sku),
    index("product_variants_product_idx").on(table.productId),
    check(
      "product_variants_stock_nonnegative",
      sql`${table.stockQuantity} >= 0`,
    ),
    check(
      "product_variants_price_nonnegative",
      sql`${table.priceOverride} IS NULL OR ${table.priceOverride} >= 0`,
    ),
  ],
);

export const productCategories = pgTable(
  "product_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("product_categories_unique").on(
      table.productId,
      table.categoryId,
    ),
    index("product_categories_category_idx").on(table.categoryId),
  ],
);

/* ------------------------------------------------------------------------- */
/* Cart                                                                      */
/* ------------------------------------------------------------------------- */

export const carts = pgTable(
  "carts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("carts_user_unique").on(table.userId)],
);

export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "cascade",
    }),
    quantity: integer("quantity").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("cart_items_unique").on(
      table.cartId,
      table.productId,
      table.variantId,
    ),
    index("cart_items_cart_idx").on(table.cartId),
    check("cart_items_quantity_positive", sql`${table.quantity} > 0`),
  ],
);

/* ------------------------------------------------------------------------- */
/* Orders                                                                    */
/* ------------------------------------------------------------------------- */

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderReference: varchar("order_reference", { length: 40 }).notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    customerName: varchar("customer_name", { length: 160 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 30 }).notNull(),
    cityId: uuid("city_id").references(() => cities.id, {
      onDelete: "set null",
    }),
    cityNameSnapshot: varchar("city_name_snapshot", { length: 120 }).notNull(),
    deliveryAddressSnapshot: text("delivery_address_snapshot").notNull(),
    customerNote: text("customer_note"),
    subtotal: money("subtotal").notNull(),
    deliveryFee: money("delivery_fee").notNull(),
    discountAmount: money("discount_amount").notNull().default("0"),
    total: money("total").notNull(),
    status: varchar("status", { length: 32 }).notNull().default("pending"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("orders_reference_unique").on(table.orderReference),
    index("orders_user_idx").on(table.userId),
    index("orders_status_idx").on(table.status),
    check("orders_subtotal_nonnegative", sql`${table.subtotal} >= 0`),
    check("orders_delivery_fee_nonnegative", sql`${table.deliveryFee} >= 0`),
    check("orders_discount_nonnegative", sql`${table.discountAmount} >= 0`),
    check("orders_total_nonnegative", sql`${table.total} >= 0`),
  ],
);

export const sellerOrders = pgTable(
  "seller_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "restrict" }),
    orderReference: varchar("order_reference", { length: 40 }).notNull(),
    status: varchar("status", { length: 32 }).notNull().default("pending"),
    subtotal: money("subtotal").notNull(),
    deliveryFee: money("delivery_fee").notNull().default("0"),
    discountAmount: money("discount_amount").notNull().default("0"),
    total: money("total").notNull(),
    sellerWhatsappSnapshot: varchar("seller_whatsapp_snapshot", {
      length: 30,
    }).notNull(),
    whatsappMessageGenerated: boolean("whatsapp_message_generated")
      .notNull()
      .default(false),
    whatsappInitiatedAt: timestamp("whatsapp_initiated_at", {
      withTimezone: true,
    }),
    sellerConfirmedAt: timestamp("seller_confirmed_at", {
      withTimezone: true,
    }),
    rejectedReason: text("rejected_reason"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("seller_orders_reference_unique").on(table.orderReference),
    uniqueIndex("seller_orders_order_seller_unique").on(
      table.orderId,
      table.sellerId,
    ),
    index("seller_orders_seller_status_idx").on(table.sellerId, table.status),
    index("seller_orders_order_idx").on(table.orderId),
    check("seller_orders_subtotal_nonnegative", sql`${table.subtotal} >= 0`),
    check("seller_orders_total_nonnegative", sql`${table.total} >= 0`),
  ],
);

export const sellerOrderItems = pgTable(
  "seller_order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sellerOrderId: uuid("seller_order_id")
      .notNull()
      .references(() => sellerOrders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "set null",
    }),
    productNameSnapshot: varchar("product_name_snapshot", {
      length: 200,
    }).notNull(),
    skuSnapshot: varchar("sku_snapshot", { length: 100 }),
    variantAttributesSnapshot: jsonb("variant_attributes_snapshot")
      .notNull()
      .default({}),
    quantity: integer("quantity").notNull(),
    unitPrice: money("unit_price").notNull(),
    subtotal: money("subtotal").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("seller_order_items_order_idx").on(table.sellerOrderId),
    check("seller_order_items_quantity_positive", sql`${table.quantity} > 0`),
    check("seller_order_items_price_nonnegative", sql`${table.unitPrice} >= 0`),
    check("seller_order_items_subtotal_nonnegative", sql`${table.subtotal} >= 0`),
  ],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "cascade",
    }),
    sellerOrderId: uuid("seller_order_id").references(() => sellerOrders.id, {
      onDelete: "cascade",
    }),
    oldStatus: varchar("old_status", { length: 32 }),
    newStatus: varchar("new_status", { length: 32 }).notNull(),
    changedBy: uuid("changed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reason: text("reason"),
    createdAt: createdAt(),
  },
  (table) => [
    index("order_status_history_order_idx").on(table.orderId),
    index("order_status_history_seller_order_idx").on(table.sellerOrderId),
    check(
      "order_status_history_exactly_one_target",
      sql`(${table.orderId} IS NOT NULL) <> (${table.sellerOrderId} IS NOT NULL)`,
    ),
  ],
);

/* ------------------------------------------------------------------------- */
/* Payments, discounts, coupons                                              */
/* ------------------------------------------------------------------------- */

export const paymentMethods = pgTable(
  "payment_methods",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("payment_methods_name_unique").on(table.name)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    paymentMethodId: uuid("payment_method_id")
      .notNull()
      .references(() => paymentMethods.id, { onDelete: "restrict" }),
    amount: money("amount").notNull(),
    status: varchar("status", { length: 32 }).notNull().default("pending"),
    transactionReference: varchar("transaction_reference", { length: 120 }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("payments_order_idx").on(table.orderId)],
);

export const productDiscounts = pgTable(
  "product_discounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    discountType: varchar("discount_type", { length: 20 }).notNull(),
    amount: money("amount").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("product_discounts_product_idx").on(table.productId),
    check(
      "product_discounts_type_valid",
      sql`${table.discountType} IN ('percentage', 'fixed')`,
    ),
    check("product_discounts_amount_nonnegative", sql`${table.amount} >= 0`),
  ],
);

export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: varchar("code", { length: 60 }).notNull(),
    discountType: varchar("discount_type", { length: 20 }).notNull(),
    discountAmount: money("discount_amount").notNull(),
    minOrderAmount: money("min_order_amount").notNull().default("0"),
    maxDiscountAmount: money("max_discount_amount"),
    usageLimit: integer("usage_limit"),
    perUserLimit: integer("per_user_limit"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("coupons_code_unique").on(table.code),
    check(
      "coupons_type_valid",
      sql`${table.discountType} IN ('percentage', 'fixed')`,
    ),
    check("coupons_amount_nonnegative", sql`${table.discountAmount} >= 0`),
    check("coupons_min_order_nonnegative", sql`${table.minOrderAmount} >= 0`),
  ],
);

export const couponUsages = pgTable(
  "coupon_usages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    couponId: uuid("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "restrict" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    discountApplied: money("discount_applied").notNull(),
    usedAt: createdAt(),
  },
  (table) => [
    uniqueIndex("coupon_usages_coupon_order_unique").on(
      table.couponId,
      table.orderId,
    ),
    index("coupon_usages_user_idx").on(table.userId),
  ],
);

/* ------------------------------------------------------------------------- */
/* Inventory                                                                 */
/* ------------------------------------------------------------------------- */

export const inventoryMovements = pgTable(
  "inventory_movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "restrict" }),
    sellerOrderId: uuid("seller_order_id").references(() => sellerOrders.id, {
      onDelete: "set null",
    }),
    movementType: varchar("movement_type", { length: 30 }).notNull(),
    quantity: integer("quantity").notNull(),
    previousStock: integer("previous_stock").notNull(),
    newStock: integer("new_stock").notNull(),
    reason: text("reason"),
    performedBy: uuid("performed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (table) => [
    index("inventory_movements_variant_idx").on(table.variantId),
    index("inventory_movements_seller_idx").on(table.sellerId),
    index("inventory_movements_order_idx").on(table.sellerOrderId),
    check("inventory_movements_stock_nonnegative", sql`${table.newStock} >= 0`),
  ],
);

/* ------------------------------------------------------------------------- */
/* Reviews                                                                   */
/* ------------------------------------------------------------------------- */

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    orderItemId: uuid("order_item_id")
      .notNull()
      .references(() => sellerOrderItems.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    title: varchar("title", { length: 160 }),
    comment: text("comment").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("reviews_order_item_unique").on(table.orderItemId),
    index("reviews_product_status_idx").on(table.productId, table.status),
    index("reviews_user_idx").on(table.userId),
    check("reviews_rating_range", sql`${table.rating} BETWEEN 1 AND 5`),
  ],
);

export const reviewImages = pgTable(
  "review_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (table) => [index("review_images_review_idx").on(table.reviewId)],
);

export const reviewReports = pgTable(
  "review_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    reportedBy: uuid("reported_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    resolvedBy: uuid("resolved_by").references(() => users.id, {
      onDelete: "set null",
    }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("review_reports_status_idx").on(table.status)],
);

export const reviewModerationActions = pgTable(
  "review_moderation_actions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    moderatorId: uuid("moderator_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    action: varchar("action", { length: 40 }).notNull(),
    oldStatus: varchar("old_status", { length: 20 }).notNull(),
    newStatus: varchar("new_status", { length: 20 }).notNull(),
    reason: text("reason"),
    createdAt: createdAt(),
  },
  (table) => [index("review_moderation_review_idx").on(table.reviewId)],
);

/* ------------------------------------------------------------------------- */
/* Notifications                                                             */
/* ------------------------------------------------------------------------- */

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    message: text("message").notNull(),
    notificationType: varchar("notification_type", { length: 40 }).notNull(),
    relatedEntityType: varchar("related_entity_type", { length: 40 }),
    relatedEntityId: uuid("related_entity_id"),
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("notifications_user_read_idx").on(table.userId, table.isRead)],
);

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    notificationType: varchar("notification_type", { length: 40 }).notNull(),
    inAppEnabled: boolean("in_app_enabled").notNull().default(true),
    emailEnabled: boolean("email_enabled").notNull().default(false),
    whatsappEnabled: boolean("whatsapp_enabled").notNull().default(false),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("notification_preferences_unique").on(
      table.userId,
      table.notificationType,
    ),
  ],
);

/* ------------------------------------------------------------------------- */
/* Analytics and audit                                                       */
/* ------------------------------------------------------------------------- */

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    sessionId: varchar("session_id", { length: 100 }),
    eventType: varchar("event_type", { length: 40 }).notNull(),
    entityType: varchar("entity_type", { length: 40 }),
    entityId: uuid("entity_id"),
    sellerId: uuid("seller_id").references(() => sellers.id, {
      onDelete: "set null",
    }),
    metadata: jsonb("metadata"),
    createdAt: createdAt(),
  },
  (table) => [
    index("analytics_events_type_created_idx").on(
      table.eventType,
      table.createdAt,
    ),
    index("analytics_events_seller_created_idx").on(
      table.sellerId,
      table.createdAt,
    ),
  ],
);

export const dailyAnalytics = pgTable(
  "daily_analytics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    date: date("date").notNull(),
    sellerId: uuid("seller_id").references(() => sellers.id, {
      onDelete: "cascade",
    }),
    totalVisitors: bigint("total_visitors", { mode: "number" })
      .notNull()
      .default(0),
    totalPageViews: bigint("total_page_views", { mode: "number" })
      .notNull()
      .default(0),
    totalProductViews: bigint("total_product_views", { mode: "number" })
      .notNull()
      .default(0),
    totalOrders: bigint("total_orders", { mode: "number" })
      .notNull()
      .default(0),
    completedOrders: bigint("completed_orders", { mode: "number" })
      .notNull()
      .default(0),
    cancelledOrders: bigint("cancelled_orders", { mode: "number" })
      .notNull()
      .default(0),
    totalRevenue: numeric("total_revenue", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    totalProductsSold: bigint("total_products_sold", { mode: "number" })
      .notNull()
      .default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("daily_analytics_date_seller_unique").on(
      table.date,
      table.sellerId,
    ),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: varchar("action", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 40 }).notNull(),
    entityId: uuid("entity_id"),
    oldValues: jsonb("old_values"),
    newValues: jsonb("new_values"),
    ipAddress: inet("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (table) => [
    index("audit_logs_user_created_idx").on(table.userId, table.createdAt),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
  ],
);

export type User = typeof users.$inferSelect;
export type Seller = typeof sellers.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type SellerOrder = typeof sellerOrders.$inferSelect;
export type SellerOrderItem = typeof sellerOrderItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
