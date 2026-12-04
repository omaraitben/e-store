import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";

export type AdminStats = {
  users: number;
  sellers: number;
  pendingSellers: number;
  products: number;
  orders: number;
  revenue: string;
  pendingReviews: number;
  pendingReports: number;
};

export async function getAdminStats(): Promise<AdminStats> {
  const [row] = await sqlClient.unsafe<AdminStats[]>(
    `select
      (select count(*)::int from users) as users,
      (select count(*)::int from sellers) as sellers,
      (select count(*)::int from sellers where is_active = false) as "pendingSellers",
      (select count(*)::int from products where deleted_at is null) as products,
      (select count(*)::int from orders) as orders,
      (select coalesce(sum(total), 0)::text from orders
       where status in ('completed','confirmed','processing','shipped','partially_shipped')) as revenue,
      (select count(*)::int from reviews where status = 'pending') as "pendingReviews",
      (select count(*)::int from review_reports where status = 'pending') as "pendingReports"`,
    [],
  );
  return (
    row ?? {
      users: 0,
      sellers: 0,
      pendingSellers: 0,
      products: 0,
      orders: 0,
      revenue: "0",
      pendingReviews: 0,
      pendingReports: 0,
    }
  );
}

export type AdminUserItem = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  isActive: boolean;
  isBanned: boolean;
  createdAt: string;
  roles: string[];
};

export async function listAdminUsers(options: {
  page: number;
  pageSize: number;
  q?: string;
  role?: string;
  status?: string;
}): Promise<{ items: AdminUserItem[]; pagination: Pagination }> {
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(
      `(u.full_name ilike $${params.length} or u.username ilike $${params.length} or u.email ilike $${params.length})`,
    );
  }
  if (options.role) {
    params.push(options.role);
    conditions.push(
      `exists (select 1 from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = u.id and r.name = $${params.length})`,
    );
  }
  if (options.status === "banned") conditions.push("u.is_banned = true");
  if (options.status === "active") conditions.push("u.is_banned = false and u.is_active = true");
  const where = conditions.length ? `where ${conditions.join(" and ")}` : "";
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<AdminUserItem[]>(
    `select u.id, u.full_name as "fullName", u.username, u.email,
            u.is_active as "isActive", u.is_banned as "isBanned",
            u.created_at as "createdAt",
            coalesce((select array_agg(r.name order by r.name)
                      from user_roles ur join roles r on r.id = ur.role_id
                      where ur.user_id = u.id), '{}') as roles
     from users u
     ${where}
     order by u.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from users u ${where}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({ ...row, createdAt: String(row.createdAt) })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export type AdminSellerItem = {
  id: string;
  storeName: string;
  whatsappNumber: string;
  isActive: boolean;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
  productCount: number;
  orderCount: number;
};

export async function listAdminSellers(options: {
  page: number;
  pageSize: number;
  q?: string;
  status?: string;
}): Promise<{ items: AdminSellerItem[]; pagination: Pagination }> {
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(
      `(s.store_name ilike $${params.length} or u.email ilike $${params.length} or u.full_name ilike $${params.length})`,
    );
  }
  if (options.status === "active") conditions.push("s.is_active = true");
  if (options.status === "pending") conditions.push("s.is_active = false");
  const where = conditions.length ? `where ${conditions.join(" and ")}` : "";
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<AdminSellerItem[]>(
    `select s.id, s.store_name as "storeName",
            s.whatsapp_number as "whatsappNumber", s.is_active as "isActive",
            s.created_at as "createdAt",
            u.full_name as "ownerName", u.email as "ownerEmail",
            (select count(*)::int from products p where p.seller_id = s.id and p.deleted_at is null) as "productCount",
            (select count(*)::int from seller_orders so where so.seller_id = s.id) as "orderCount"
     from sellers s join users u on u.id = s.user_id
     ${where}
     order by s.is_active asc, s.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from sellers s join users u on u.id = s.user_id ${where}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({ ...row, createdAt: String(row.createdAt) })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export type AdminProductItem = {
  id: string;
  name: string;
  slug: string;
  basePrice: string;
  price: string;
  stock: number;
  isActive: boolean;
  sellerName: string;
  imageUrl: string | null;
  createdAt: string;
};

export async function listAdminProducts(options: {
  page: number;
  pageSize: number;
  q?: string;
  status?: string;
}): Promise<{ items: AdminProductItem[]; pagination: Pagination }> {
  const conditions = ["p.deleted_at is null"];
  const params: (string | number)[] = [];
  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(
      `(p.name ilike $${params.length} or s.store_name ilike $${params.length})`,
    );
  }
  if (options.status === "active") conditions.push("p.is_active = true");
  if (options.status === "inactive") conditions.push("p.is_active = false");
  const where = `where ${conditions.join(" and ")}`;
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<AdminProductItem[]>(
    `select p.id, p.name, p.slug, p.base_price::text as "basePrice",
            (select coalesce(min(coalesce(price_override, p.base_price)), p.base_price)::text
             from product_variants where product_id = p.id and is_active) as price,
            (select coalesce(sum(stock_quantity), 0)::int from product_variants
             where product_id = p.id and is_active) as stock,
            p.is_active as "isActive", s.store_name as "sellerName",
            (select image_url from product_images where product_id = p.id
             order by is_primary desc, position asc limit 1) as "imageUrl",
            p.created_at as "createdAt"
     from products p join sellers s on s.id = p.seller_id
     ${where}
     order by p.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from products p join sellers s on s.id = p.seller_id ${where}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({ ...row, createdAt: String(row.createdAt) })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export type AdminOrderItem = {
  id: string;
  reference: string;
  status: string;
  total: string;
  customerName: string;
  customerPhone: string;
  sellerOrderCount: number;
  itemCount: number;
  createdAt: string;
};

export async function listAdminOrders(options: {
  page: number;
  pageSize: number;
  q?: string;
  status?: string;
}): Promise<{ items: AdminOrderItem[]; pagination: Pagination }> {
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(
      `(o.order_reference ilike $${params.length} or o.customer_name ilike $${params.length} or o.customer_phone ilike $${params.length})`,
    );
  }
  if (options.status) {
    params.push(options.status);
    conditions.push(`o.status = $${params.length}`);
  }
  const where = conditions.length ? `where ${conditions.join(" and ")}` : "";
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<AdminOrderItem[]>(
    `select o.id, o.order_reference as reference, o.status, o.total::text as total,
            o.customer_name as "customerName", o.customer_phone as "customerPhone",
            o.created_at as "createdAt",
            (select count(*)::int from seller_orders so where so.order_id = o.id) as "sellerOrderCount",
            (select coalesce(sum(soi.quantity),0)::int from seller_order_items soi
             join seller_orders so on so.id = soi.seller_order_id
             where so.order_id = o.id) as "itemCount"
     from orders o
     ${where}
     order by o.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from orders o ${where}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({ ...row, createdAt: String(row.createdAt) })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export type AdminOrderDetail = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  cityName: string;
  deliveryAddress: string;
  customerNote: string | null;
  subtotal: string;
  deliveryFee: string;
  discountAmount: string;
  total: string;
  createdAt: string;
  sellerOrders: {
    id: string;
    reference: string;
    storeName: string;
    status: string;
    total: string;
  }[];
};

export async function getAdminOrderDetail(
  orderId: string,
): Promise<AdminOrderDetail | null> {
  const [order] = await sqlClient.unsafe<
    Omit<AdminOrderDetail, "sellerOrders">[]
  >(
    `select id, order_reference as reference, status,
            customer_name as "customerName", customer_phone as "customerPhone",
            city_name_snapshot as "cityName",
            delivery_address_snapshot as "deliveryAddress",
            customer_note as "customerNote",
            subtotal::text as subtotal, delivery_fee::text as "deliveryFee",
            discount_amount::text as "discountAmount", total::text as total,
            created_at as "createdAt"
     from orders where id = $1`,
    [orderId],
  );
  if (!order) return null;

  const sellerOrders = await sqlClient.unsafe<AdminOrderDetail["sellerOrders"]>(
    `select so.id, so.order_reference as reference, s.store_name as "storeName",
            so.status, so.total::text as total
     from seller_orders so join sellers s on s.id = so.seller_id
     where so.order_id = $1 order by s.store_name asc`,
    [orderId],
  );

  return { ...order, createdAt: String(order.createdAt), sellerOrders };
}

export type AuditLogItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  userName: string | null;
  userEmail: string | null;
};

export async function listAuditLogs(options: {
  page: number;
  pageSize: number;
  q?: string;
}): Promise<{ items: AuditLogItem[]; pagination: Pagination }> {
  const params: (string | number)[] = [];
  let where = "";
  if (options.q) {
    params.push(`%${options.q}%`);
    where = `where a.action ilike $${params.length} or a.entity_type ilike $${params.length}`;
  }
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<AuditLogItem[]>(
    `select a.id, a.action, a.entity_type as "entityType",
            a.entity_id as "entityId", a.created_at as "createdAt",
            u.full_name as "userName", u.email as "userEmail"
     from audit_logs a left join users u on u.id = a.user_id
     ${where}
     order by a.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );
  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from audit_logs a ${where}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({ ...row, createdAt: String(row.createdAt) })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export async function getPlatformAnalytics() {
  const [totals] = await sqlClient.unsafe<
    {
      totalOrders: number;
      totalRevenue: string;
      products: number;
      sellers: number;
      customers: number;
    }[]
  >(
    `select
      (select count(*)::int from orders) as "totalOrders",
      (select coalesce(sum(total), 0)::text from orders where status = 'completed') as "totalRevenue",
      (select count(*)::int from products where deleted_at is null) as products,
      (select count(*)::int from sellers where is_active = true) as sellers,
      (select count(*)::int from users) as customers`,
    [],
  );

  const ordersByDay = await sqlClient.unsafe<
    { day: string; orders: number; revenue: string }[]
  >(
    `select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day,
            count(*)::int as orders,
            coalesce(sum(total), 0)::text as revenue
     from orders
     where created_at >= now() - interval '30 days'
     group by 1 order by 1 asc`,
    [],
  );

  const topSellers = await sqlClient.unsafe<
    { storeName: string; revenue: string; orders: number }[]
  >(
    `select s.store_name as "storeName",
            coalesce(sum(so.total), 0)::text as revenue,
            count(*)::int as orders
     from seller_orders so join sellers s on s.id = so.seller_id
     where so.status = 'delivered'
     group by s.id, s.store_name
     order by sum(so.total) desc limit 5`,
    [],
  );

  return { totals, ordersByDay, topSellers };
}
