import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";

export type SellerDashboardStats = {
  totalOrders: number;
  pendingOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  revenue: string;
  productCount: number;
  lowStockCount: number;
  averageRating: string;
  reviewCount: number;
};

export async function getSellerDashboardStats(
  sellerId: string,
): Promise<SellerDashboardStats> {
  const [row] = await sqlClient.unsafe<
    {
      totalOrders: number;
      pendingOrders: number;
      activeOrders: number;
      deliveredOrders: number;
      revenue: string;
      productCount: number;
      lowStockCount: number;
      averageRating: string;
      reviewCount: number;
    }[]
  >(
    `select
      (select count(*)::int from seller_orders where seller_id = $1) as "totalOrders",
      (select count(*)::int from seller_orders where seller_id = $1 and status = 'pending') as "pendingOrders",
      (select count(*)::int from seller_orders where seller_id = $1 and status in ('confirmed','processing','shipped')) as "activeOrders",
      (select count(*)::int from seller_orders where seller_id = $1 and status = 'delivered') as "deliveredOrders",
      (select coalesce(sum(total), 0)::text from seller_orders where seller_id = $1 and status = 'delivered') as revenue,
      (select count(*)::int from products where seller_id = $1 and deleted_at is null) as "productCount",
      (select count(*)::int from product_variants pv join products p on p.id = pv.product_id
       where p.seller_id = $1 and p.deleted_at is null and pv.is_active and pv.stock_quantity <= 5) as "lowStockCount",
      (select coalesce(round(avg(r.rating)::numeric, 1), 0)::text from reviews r
       join products p on p.id = r.product_id
       where p.seller_id = $1 and r.status = 'approved') as "averageRating",
      (select count(*)::int from reviews r join products p on p.id = r.product_id
       where p.seller_id = $1 and r.status = 'approved') as "reviewCount"`,
    [sellerId],
  );

  return (
    row ?? {
      totalOrders: 0,
      pendingOrders: 0,
      activeOrders: 0,
      deliveredOrders: 0,
      revenue: "0",
      productCount: 0,
      lowStockCount: 0,
      averageRating: "0",
      reviewCount: 0,
    }
  );
}

export type SellerProductListItem = {
  id: string;
  name: string;
  slug: string;
  basePrice: string;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  price: string;
  stock: number;
  variantCount: number;
  imageUrl: string | null;
};

export async function listSellerProducts(
  sellerId: string,
  options: { page: number; pageSize: number; q?: string; status?: string },
): Promise<{ items: SellerProductListItem[]; pagination: Pagination }> {
  const conditions = ["p.seller_id = $1", "p.deleted_at is null"];
  const params: (string | number)[] = [sellerId];
  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(
      `(p.name ilike $${params.length} or p.slug ilike $${params.length})`,
    );
  }
  if (options.status === "active") conditions.push("p.is_active = true");
  if (options.status === "inactive") conditions.push("p.is_active = false");

  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<
    {
      id: string;
      name: string;
      slug: string;
      basePrice: string;
      isActive: boolean;
      isFeatured: boolean;
      createdAt: string;
      price: string;
      stock: number;
      variantCount: number;
      imageUrl: string | null;
    }[]
  >(
    `select p.id, p.name, p.slug, p.base_price::text as "basePrice",
            p.is_active as "isActive", p.is_featured as "isFeatured",
            p.created_at as "createdAt",
            (select coalesce(min(coalesce(price_override, p.base_price)), p.base_price)::text
             from product_variants where product_id = p.id and is_active) as price,
            (select coalesce(sum(stock_quantity), 0)::int from product_variants
             where product_id = p.id and is_active) as stock,
            (select count(*)::int from product_variants where product_id = p.id and is_active) as "variantCount",
            (select image_url from product_images where product_id = p.id
             order by is_primary desc, position asc limit 1) as "imageUrl"
     from products p
     where ${conditions.join(" and ")}
     order by p.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from products p where ${conditions.join(" and ")}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({
      ...row,
      createdAt: String(row.createdAt),
    })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export type SellerVariantRow = {
  id: string;
  sku: string;
  attributes: Record<string, unknown>;
  priceOverride: string | null;
  stockQuantity: number;
  isActive: boolean;
};

export type SellerProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  basePrice: string;
  isActive: boolean;
  isFeatured: boolean;
  images: { id: string; imageUrl: string }[];
  variants: SellerVariantRow[];
  categoryIds: string[];
};

export async function getSellerProductDetail(
  sellerId: string,
  productId: string,
): Promise<SellerProductDetail | null> {
  const [product] = await sqlClient.unsafe<
    {
      id: string;
      name: string;
      slug: string;
      description: string;
      basePrice: string;
      isActive: boolean;
      isFeatured: boolean;
    }[]
  >(
    `select id, name, slug, description, base_price::text as "basePrice",
            is_active as "isActive", is_featured as "isFeatured"
     from products where id = $1 and seller_id = $2 and deleted_at is null`,
    [productId, sellerId],
  );
  if (!product) return null;

  const [images, variants, categories] = await Promise.all([
    sqlClient.unsafe<{ id: string; imageUrl: string }[]>(
      `select id, image_url as "imageUrl" from product_images
       where product_id = $1 order by position asc, created_at asc`,
      [productId],
    ),
    sqlClient.unsafe<SellerVariantRow[]>(
      `select id, sku, attributes, price_override::text as "priceOverride",
              stock_quantity as "stockQuantity", is_active as "isActive"
       from product_variants where product_id = $1 and is_active = true order by created_at asc`,
      [productId],
    ),
    sqlClient.unsafe<{ categoryId: string }[]>(
      `select category_id as "categoryId" from product_categories where product_id = $1`,
      [productId],
    ),
  ]);

  return {
    ...product,
    images,
    variants: variants.map((variant) => ({
      ...variant,
      attributes: (variant.attributes ?? {}) as Record<string, unknown>,
    })),
    categoryIds: categories.map((category) => category.categoryId),
  };
}

export type SellerReviewItem = {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  status: string;
  createdAt: string;
  productName: string;
  authorName: string;
};

export async function listSellerReviews(
  sellerId: string,
  page: number,
  pageSize: number,
): Promise<{ items: SellerReviewItem[]; pagination: Pagination }> {
  const offset = (page - 1) * pageSize;
  const rows = await sqlClient.unsafe<SellerReviewItem[]>(
    `select r.id, r.rating, r.title, r.comment, r.status,
            r.created_at as "createdAt", p.name as "productName",
            u.full_name as "authorName"
     from reviews r
     join products p on p.id = r.product_id
     join users u on u.id = r.user_id
     where p.seller_id = $1
     order by r.created_at desc
     limit $2 offset $3`,
    [sellerId, pageSize, offset],
  );
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from reviews r join products p on p.id = r.product_id where p.seller_id = $1`,
    [sellerId],
  );
  return {
    items: rows,
    pagination: buildPagination(page, pageSize, Number(countRows[0]?.count ?? 0)),
  };
}

export async function getSellerAnalytics(sellerId: string) {
  const [revenueByDay, topProducts] = await Promise.all([
    sqlClient.unsafe<
      { day: string; revenue: string; orders: number }[]
    >(
      `select to_char(date_trunc('day', updated_at), 'YYYY-MM-DD') as day,
              coalesce(sum(total), 0)::text as revenue, count(*)::int as orders
       from seller_orders
       where seller_id = $1 and status = 'delivered'
         and updated_at >= now() - interval '30 days'
       group by 1 order by 1 asc`,
      [sellerId],
    ),
    sqlClient.unsafe<
      { name: string; quantity: number; revenue: string }[]
    >(
      `select soi.product_name_snapshot as name,
              sum(soi.quantity)::int as quantity,
              coalesce(sum(soi.subtotal), 0)::text as revenue
       from seller_order_items soi
       join seller_orders so on so.id = soi.seller_order_id
       where so.seller_id = $1 and so.status = 'delivered'
       group by 1 order by quantity desc limit 5`,
      [sellerId],
    ),
  ]);
  return { revenueByDay, topProducts };
}
