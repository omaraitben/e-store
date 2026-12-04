export const PERMISSIONS = {
  productsCreate: "products.create",
  productsUpdate: "products.update",
  productsDelete: "products.delete",
  productsView: "products.view",
  productsModerate: "products.moderate",
  ordersView: "orders.view",
  ordersConfirm: "orders.confirm",
  ordersReject: "orders.reject",
  ordersUpdateStatus: "orders.update_status",
  usersManage: "users.manage",
  usersBan: "users.ban",
  sellersManage: "sellers.manage",
  sellersView: "sellers.view",
  categoriesManage: "categories.manage",
  reviewsModerate: "reviews.moderate",
  reviewsView: "reviews.view",
  analyticsView: "analytics.view",
  auditLogsView: "audit_logs.view",
  couponsManage: "coupons.manage",
  citiesManage: "cities.manage",
  paymentMethodsManage: "payment_methods.manage",
  rolesManage: "roles.manage",
  notificationsManage: "notifications.manage",
  settingsManage: "settings.manage",
} as const;

export type PermissionName =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: Array<{
  name: PermissionName;
  description: string;
}> = [
  { name: PERMISSIONS.productsCreate, description: "Create products" },
  { name: PERMISSIONS.productsUpdate, description: "Update products" },
  { name: PERMISSIONS.productsDelete, description: "Deactivate products" },
  { name: PERMISSIONS.productsView, description: "View product data" },
  { name: PERMISSIONS.productsModerate, description: "Moderate any product" },
  { name: PERMISSIONS.ordersView, description: "View orders" },
  { name: PERMISSIONS.ordersConfirm, description: "Confirm orders" },
  { name: PERMISSIONS.ordersReject, description: "Reject orders" },
  {
    name: PERMISSIONS.ordersUpdateStatus,
    description: "Advance order status",
  },
  { name: PERMISSIONS.usersManage, description: "Manage users" },
  { name: PERMISSIONS.usersBan, description: "Ban and unban users" },
  { name: PERMISSIONS.sellersManage, description: "Manage sellers" },
  { name: PERMISSIONS.sellersView, description: "View sellers" },
  { name: PERMISSIONS.categoriesManage, description: "Manage categories" },
  { name: PERMISSIONS.reviewsModerate, description: "Moderate reviews" },
  { name: PERMISSIONS.reviewsView, description: "View reviews" },
  { name: PERMISSIONS.analyticsView, description: "View analytics" },
  { name: PERMISSIONS.auditLogsView, description: "View audit logs" },
  { name: PERMISSIONS.couponsManage, description: "Manage coupons" },
  { name: PERMISSIONS.citiesManage, description: "Manage cities and delivery" },
  {
    name: PERMISSIONS.paymentMethodsManage,
    description: "Manage payment methods",
  },
  { name: PERMISSIONS.rolesManage, description: "Manage roles and permissions" },
  {
    name: PERMISSIONS.notificationsManage,
    description: "Manage notifications",
  },
  { name: PERMISSIONS.settingsManage, description: "Manage platform settings" },
];

export const ROLE_NAMES = [
  "user",
  "seller",
  "admin",
  "panel_admin",
  "board_manager",
] as const;

export type RoleName = (typeof ROLE_NAMES)[number];

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  user: "Customer who can browse, order, and review products.",
  seller: "Store owner who manages their own products and orders.",
  admin: "Platform administrator with full access.",
  panel_admin: "Administrator limited to explicitly granted permissions.",
  board_manager: "Reviews and review reports moderator.",
};

export const ROLE_PERMISSIONS: Record<RoleName, PermissionName[]> = {
  user: [],
  seller: [
    PERMISSIONS.productsCreate,
    PERMISSIONS.productsUpdate,
    PERMISSIONS.productsDelete,
    PERMISSIONS.productsView,
    PERMISSIONS.ordersView,
    PERMISSIONS.ordersConfirm,
    PERMISSIONS.ordersReject,
    PERMISSIONS.ordersUpdateStatus,
    PERMISSIONS.analyticsView,
    PERMISSIONS.reviewsView,
  ],
  admin: ALL_PERMISSIONS.map((permission) => permission.name),
  panel_admin: [],
  board_manager: [PERMISSIONS.reviewsModerate, PERMISSIONS.reviewsView],
};

export const ADMIN_AREA_PERMISSIONS: PermissionName[] = [
  PERMISSIONS.usersManage,
  PERMISSIONS.sellersManage,
  PERMISSIONS.productsModerate,
  PERMISSIONS.ordersView,
  PERMISSIONS.categoriesManage,
  PERMISSIONS.citiesManage,
  PERMISSIONS.paymentMethodsManage,
  PERMISSIONS.couponsManage,
  PERMISSIONS.reviewsModerate,
  PERMISSIONS.analyticsView,
  PERMISSIONS.auditLogsView,
  PERMISSIONS.rolesManage,
  PERMISSIONS.notificationsManage,
  PERMISSIONS.settingsManage,
];
