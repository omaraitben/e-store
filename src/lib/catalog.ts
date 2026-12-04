import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";

export type CatalogSort =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "popular"
  | "name";

export type CatalogFilters = {
  q?: string;
  category?: string;
  seller?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
  featured?: boolean;
  discounted?: boolean;
  sort?: CatalogSort;
  page: number;
  pageSize: number;
};

export type ProductListItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  basePrice: string;
  isFeatured: boolean;
  createdAt: string;
  sellerId: string;
  storeName: string;
  price: string;
  stock: number;
  imageUrl: string | null;
  rating: string;
  reviewCount: number;
};

export type ProductListResult = {
  items: ProductListItem[];
  pagination: Pagination;
};

const SORT_CLAUSES: Record<CatalogSort, string> = {
  newest: 'catalog."createdAt" desc',
  price_asc: 'catalog.min_price asc nulls last, catalog."createdAt" desc',
  price_desc: 'catalog.min_price desc nulls last, catalog."createdAt" desc',
  popular:
    'catalog.review_count desc, catalog.rating desc, catalog."createdAt" desc',
  name: "catalog.name asc",
};

export async function listProducts(
  filters: CatalogFilters,
): Promise<ProductListResult> {
  const conditions = [
    "p.is_active = true",
    "p.deleted_at is null",
    "s.is_active = true",
  ];
  const params: (string | number | boolean)[] = [];

  const add = (value: string | number | boolean) => {
    params.push(value);
    return `$${params.length}`;
  };

  if (filters.q) {
    const term = `%${filters.q}%`;
    conditions.push(
      `(p.name ilike ${add(term)} or p.description ilike ${add(term)} or s.store_name ilike ${add(term)})`,
    );
  }
  if (filters.category) {
    conditions.push(
      `exists (
        select 1 from product_categories pc
        join categories c on c.id = pc.category_id
        where pc.product_id = p.id and c.slug = ${add(filters.category)}
      )`,
    );
  }
  if (filters.seller) {
    conditions.push(`s.id = ${add(filters.seller)}`);
  }
  if (filters.minPrice && Number.isFinite(Number(filters.minPrice))) {
    conditions.push(
      `coalesce((select min(coalesce(pv.price_override, p.base_price)) from product_variants pv where pv.product_id = p.id and pv.is_active), p.base_price) >= ${add(Number(filters.minPrice))}`,
    );
  }
  if (filters.maxPrice && Number.isFinite(Number(filters.maxPrice))) {
    conditions.push(
      `coalesce((select min(coalesce(pv.price_override, p.base_price)) from product_variants pv where pv.product_id = p.id and pv.is_active), p.base_price) <= ${add(Number(filters.maxPrice))}`,
    );
  }
  if (filters.inStock) {
    conditions.push(
      `coalesce((select sum(pv.stock_quantity) from product_variants pv where pv.product_id = p.id and pv.is_active), 0) > 0`,
    );
  }
  if (filters.featured) {
    conditions.push("p.is_featured = true");
  }
  if (filters.discounted) {
    conditions.push(
      `exists (
        select 1 from product_discounts pd
        where pd.product_id = p.id and pd.is_active = true
          and (pd.starts_at is null or pd.starts_at <= now())
          and (pd.expires_at is null or pd.expires_at >= now())
      )`,
    );
  }

  const where = `where ${conditions.join(" and ")}`;
  const sort = SORT_CLAUSES[filters.sort ?? "newest"] ?? SORT_CLAUSES.newest;
  const offset = (filters.page - 1) * filters.pageSize;

  const limitPlaceholder = add(filters.pageSize);
  const offsetPlaceholder = add(offset);

  const baseSelect = `
    select
      p.id,
      p.name,
      p.slug,
      p.description,
      p.base_price as "basePrice",
      p.is_featured as "isFeatured",
      p.created_at as "createdAt",
      s.id as "sellerId",
      s.store_name as "storeName",
      coalesce(
        (select min(coalesce(pv.price_override, p.base_price))
         from product_variants pv
         where pv.product_id = p.id and pv.is_active),
        p.base_price
      ) as min_price,
      coalesce(
        (select sum(pv.stock_quantity)
         from product_variants pv
         where pv.product_id = p.id and pv.is_active),
        0
      )::int as stock,
      (select pi.image_url
       from product_images pi
       where pi.product_id = p.id
       order by pi.is_primary desc, pi.position asc
       limit 1) as "imageUrl",
      coalesce(
        (select round(avg(r.rating)::numeric, 1)
         from reviews r
         where r.product_id = p.id and r.status = 'approved'),
        0
      )::text as rating,
      coalesce(
        (select count(*) from reviews r
         where r.product_id = p.id and r.status = 'approved'),
        0
      )::int as review_count
    from products p
    join sellers s on s.id = p.seller_id
  `;

  const rows = await sqlClient.unsafe<Record<string, unknown>[]>(
    `
    select * from (${baseSelect} ${where}) as catalog
    order by ${sort}
    limit ${limitPlaceholder} offset ${offsetPlaceholder}
    `,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(distinct p.id)::text as count from products p join sellers s on s.id = p.seller_id ${where}`,
    countParams,
  );

  const items = rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description),
    basePrice: String(row.basePrice),
    isFeatured: Boolean(row.isFeatured),
    createdAt: String(row.createdAt),
    sellerId: String(row.sellerId),
    storeName: String(row.storeName),
    price: String(row.min_price),
    stock: Number(row.stock),
    imageUrl: row.imageUrl ? String(row.imageUrl) : null,
    rating: String(row.rating),
    reviewCount: Number(row.review_count),
  }));

  const total = Number(countRows[0]?.count ?? 0);
  return {
    items,
    pagination: buildPagination(filters.page, filters.pageSize, total),
  };
}

export type ProductImage = {
  id: string;
  imageUrl: string;
  position: number;
  isPrimary: boolean;
};

export type ProductVariantDetail = {
  id: string;
  sku: string;
  attributes: Record<string, unknown>;
  priceOverride: string | null;
  effectivePrice: string;
  stockQuantity: number;
  isActive: boolean;
};

export type ProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  basePrice: string;
  isActive: boolean;
  isFeatured: boolean;
  sellerId: string;
  storeName: string;
  storeDescription: string | null;
  whatsappEnabled: boolean;
  sellerActive: boolean;
  deletedAt: string | null;
  createdAt: string;
  images: ProductImage[];
  variants: ProductVariantDetail[];
  categories: { id: string; name: string; slug: string }[];
  rating: string;
  reviewCount: number;
};

export async function getProductBySlug(
  slug: string,
): Promise<ProductDetail | null> {
  const [product] = await sqlClient.unsafe<
    Record<string, unknown>[]
  >(
    `
      select
        p.id, p.name, p.slug, p.description, p.base_price as "basePrice",
        p.is_active as "isActive", p.is_featured as "isFeatured",
        p.created_at as "createdAt",
        s.id as "sellerId", s.store_name as "storeName",
        s.store_description as "storeDescription",
        s.whatsapp_enabled as "whatsappEnabled",
        s.is_active as "sellerActive",
        p.deleted_at as "deletedAt",
        coalesce(
          (select round(avg(r.rating)::numeric, 1) from reviews r
           where r.product_id = p.id and r.status = 'approved'), 0
        )::text as rating,
        coalesce(
          (select count(*) from reviews r
           where r.product_id = p.id and r.status = 'approved'), 0
        )::int as "reviewCount"
      from products p
      join sellers s on s.id = p.seller_id
      where p.slug = $1 and p.deleted_at is null
      limit 1
    `,
    [slug],
  );

  if (!product) return null;

  const productId = String(product.id);

  const images = await sqlClient.unsafe<Record<string, unknown>[]>(
    `select id, image_url as "imageUrl", position, is_primary as "isPrimary"
     from product_images where product_id = $1
     order by is_primary desc, position asc`,
    [productId],
  );

  const variants = await sqlClient.unsafe<Record<string, unknown>[]>(
    `select id, sku, attributes,
            price_override as "priceOverride",
            coalesce(price_override, (select base_price from products where id = $1)) as "effectivePrice",
            stock_quantity as "stockQuantity", is_active as "isActive"
     from product_variants where product_id = $1
     order by created_at asc`,
    [productId],
  );

  const categoryRows = await sqlClient.unsafe<Record<string, unknown>[]>(
    `select c.id, c.name, c.slug
     from categories c
     join product_categories pc on pc.category_id = c.id
     where pc.product_id = $1`,
    [productId],
  );

  return {
    id: productId,
    name: String(product.name),
    slug: String(product.slug),
    description: String(product.description),
    basePrice: String(product.basePrice),
    isActive: Boolean(product.isActive),
    isFeatured: Boolean(product.isFeatured),
    sellerId: String(product.sellerId),
    storeName: String(product.storeName),
    storeDescription: product.storeDescription
      ? String(product.storeDescription)
      : null,
    whatsappEnabled: Boolean(product.whatsappEnabled),
    sellerActive: Boolean(product.sellerActive),
    deletedAt: product.deletedAt ? String(product.deletedAt) : null,
    createdAt: String(product.createdAt),
    rating: String(product.rating),
    reviewCount: Number(product.reviewCount),
    images: images.map((row) => ({
      id: String(row.id),
      imageUrl: String(row.imageUrl),
      position: Number(row.position),
      isPrimary: Boolean(row.isPrimary),
    })),
    variants: variants.map((row) => ({
      id: String(row.id),
      sku: String(row.sku),
      attributes: (row.attributes ?? {}) as Record<string, unknown>,
      priceOverride: row.priceOverride ? String(row.priceOverride) : null,
      effectivePrice: String(row.effectivePrice),
      stockQuantity: Number(row.stockQuantity),
      isActive: Boolean(row.isActive),
    })),
    categories: categoryRows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
    })),
  };
}

export async function listCategories() {
  return sqlClient.unsafe<
    { id: string; name: string; slug: string; description: string | null }[]
  >(
    `select id, name, slug, description from categories order by name asc`,
    [],
  );
}

export async function listCategoriesWithCounts() {
  return sqlClient.unsafe<
    {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      parentId: string | null;
      productCount: number;
    }[]
  >(
    `select c.id, c.name, c.slug, c.description, c.parent_id as "parentId",
            (select count(*)::int from product_categories pc
             join products p on p.id = pc.product_id
             join sellers s on s.id = p.seller_id
             where pc.category_id = c.id and p.is_active = true
               and p.deleted_at is null and s.is_active = true) as "productCount"
     from categories c order by c.name asc`,
    [],
  );
}

export async function getCategoryBySlug(slug: string) {
  const [row] = await sqlClient.unsafe<
    { id: string; name: string; slug: string; description: string | null }[]
  >(
    `select id, name, slug, description from categories where slug = $1 limit 1`,
    [slug],
  );
  return row ?? null;
}

export async function listCities() {
  return sqlClient.unsafe<
    { id: string; name: string; deliveryFee: string; isActive: boolean }[]
  >(
    `select id, name, delivery_fee as "deliveryFee", is_active as "isActive"
     from cities where is_active = true order by name asc`,
    [],
  );
}
