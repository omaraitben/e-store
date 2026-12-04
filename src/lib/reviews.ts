import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";

export type PublicReview = {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  images: { id: string; imageUrl: string }[];
};

export type ReviewRatingBreakdown = {
  total: number;
  average: number;
  counts: Record<1 | 2 | 3 | 4 | 5, number>;
};

export async function getReviewRatingBreakdown(
  productId: string,
): Promise<ReviewRatingBreakdown> {
  const rows = await sqlClient.unsafe<{ rating: number; count: string }[]>(
    `select rating, count(*)::text as count
     from reviews
     where product_id = $1 and status = 'approved'
     group by rating`,
    [productId],
  );

  const counts: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  let total = 0;
  let weighted = 0;
  for (const row of rows) {
    const rating = Number(row.rating) as 1 | 2 | 3 | 4 | 5;
    const count = Number(row.count);
    if (!(rating in counts)) continue;
    counts[rating] = count;
    total += count;
    weighted += rating * count;
  }

  return {
    total,
    average: total > 0 ? weighted / total : 0,
    counts,
  };
}

export async function listApprovedReviews(
  productId: string,
  page = 1,
  pageSize = 6,
): Promise<{ items: PublicReview[]; pagination: Pagination }> {
  const offset = (page - 1) * pageSize;
  const rows = await sqlClient.unsafe<
    {
      id: string;
      rating: number;
      title: string | null;
      comment: string;
      createdAt: string;
      authorName: string;
      authorUsername: string;
    }[]
  >(
    `select r.id, r.rating, r.title, r.comment, r.created_at as "createdAt",
            u.full_name as "authorName", u.username as "authorUsername"
     from reviews r join users u on u.id = r.user_id
     where r.product_id = $1 and r.status = 'approved'
     order by r.created_at desc
     limit $2 offset $3`,
    [productId, pageSize, offset],
  );

  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from reviews where product_id = $1 and status = 'approved'`,
    [productId],
  );

  const ids = rows.map((row) => row.id);
  let images: { id: string; reviewId: string; imageUrl: string }[] = [];
  if (ids.length > 0) {
    images = await sqlClient.unsafe(
      `select id, review_id as "reviewId", image_url as "imageUrl"
       from review_images where review_id = any($1::uuid[]) order by position asc`,
      [ids],
    );
  }

  const items: PublicReview[] = rows.map((row) => ({
    id: row.id,
    rating: row.rating,
    title: row.title,
    comment: row.comment,
    createdAt: String(row.createdAt),
    authorName: row.authorName,
    authorUsername: row.authorUsername,
    images: images
      .filter((image) => image.reviewId === row.id)
      .map((image) => ({ id: image.id, imageUrl: image.imageUrl })),
  }));

  return {
    items,
    pagination: buildPagination(page, pageSize, Number(countRows[0]?.count ?? 0)),
  };
}

export async function getReviewEligibility(
  userId: string,
  orderItemId: string,
) {
  const [row] = await sqlClient.unsafe<
    {
      itemId: string;
      productId: string;
      sellerOrderStatus: string;
      sellerId: string;
      orderUserId: string;
      existingReviewId: string | null;
    }[]
  >(
    `select soi.id as "itemId", soi.product_id as "productId",
            so.status as "sellerOrderStatus", so.seller_id as "sellerId",
            o.user_id as "orderUserId",
            (select r.id from reviews r where r.order_item_id = soi.id limit 1) as "existingReviewId"
     from seller_order_items soi
     join seller_orders so on so.id = soi.seller_order_id
     join orders o on o.id = so.order_id
     where soi.id = $1`,
    [orderItemId],
  );
  if (!row) return null;
  if (row.orderUserId !== userId) return null;
  if (row.sellerOrderStatus !== "delivered") return null;
  if (row.existingReviewId) return null;
  return row;
}
