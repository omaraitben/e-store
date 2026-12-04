import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";

export type SellerProductItem = {
  id: string;
  name: string;
  slug: string;
  basePrice: string;
  price: string;
  stock: number;
  variantCount: number;
  isActive: boolean;
  isFeatured: boolean;
  imageUrl: string | null;
  categoryNames: string[];
  createdAt: string;
};

export async function listSellerProducts(options: {
  sellerId: string;
  page: number;
  pageSize: number;
  q?: string;
  status?: string;
}): Promise<{ items: SellerProductItem[]; pagination: Pagination }> {
  const conditions = ["p.seller_id = $1", "p.deleted_at is null"];
  const params: (string | number)[] = [options.sellerId];

  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(`p.name ilike $${params.length}`);
  }
  if (options.status === "active") conditions.push("p.is_active = true");
  if (options.status === "inactive") conditions.push("p.is_active = false");

  const where = `where ${conditions.join(" and ")}`;
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<
    (Omit<SellerProductItem, "createdAt"> & { createdAt: string | Date })[]
  >(
    `select p.id, p.name, p.slug, p.base_price::text as "basePrice",
            coalesce(
              (select min(coalesce(pv.price_override, p.base_price))
               from product_variants pv
               where pv.product_id = p.id and pv.is_active),
              p.base_price
            )::text as price,
            coalesce(
              (select sum(pv.stock_quantity)
               from product_variants pv
               where pv.product_id = p.id and pv.is_active),
              0
            )::int as stock,
            (select count(*)::int from product_variants pv
             where pv.product_id = p.id) as "variantCount",
            p.is_active as "isActive", p.is_featured as "isFeatured",
            (select pi.image_url from product_images pi
             where pi.product_id = p.id
             order by pi.is_primary desc, pi.position asc limit 1) as "imageUrl",
            coalesce(
              (select array_agg(c.name order by c.name)
               from product_categories pc
               join categories c on c.id = pc.category_id
               where pc.product_id = p.id),
              '{}'
            ) as "categoryNames",
            p.created_at as "createdAt"
     from products p
     ${where}
     order by p.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from products p ${where}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({
      ...row,
      createdAt: String(row.createdAt),
      categoryNames: row.categoryNames ?? [],
    })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}
