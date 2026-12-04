import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";

export type ModerationStats = {
  pendingReviews: number;
  pendingReports: number;
  approvedReviews: number;
  rejectedReviews: number;
};

export async function getModerationStats(): Promise<ModerationStats> {
  const [row] = await sqlClient.unsafe<ModerationStats[]>(
    `select
      (select count(*)::int from reviews where status = 'pending') as "pendingReviews",
      (select count(*)::int from review_reports where status = 'pending') as "pendingReports",
      (select count(*)::int from reviews where status = 'approved') as "approvedReviews",
      (select count(*)::int from reviews where status = 'rejected') as "rejectedReviews"`,
    [],
  );
  return (
    row ?? {
      pendingReviews: 0,
      pendingReports: 0,
      approvedReviews: 0,
      rejectedReviews: 0,
    }
  );
}

export type ModerationReviewItem = {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  status: string;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  productName: string;
  productSlug: string;
  sellerName: string;
  reportCount: number;
};

export async function listModerationReviews(
  options: { page: number; pageSize: number; status?: string; q?: string },
): Promise<{ items: ModerationReviewItem[]; pagination: Pagination }> {
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  if (options.status) {
    params.push(options.status);
    conditions.push(`r.status = $${params.length}`);
  }
  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(
      `(p.name ilike $${params.length} or u.full_name ilike $${params.length} or r.comment ilike $${params.length})`,
    );
  }
  const where = conditions.length ? `where ${conditions.join(" and ")}` : "";
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<ModerationReviewItem[]>(
    `select r.id, r.rating, r.title, r.comment, r.status,
            r.created_at as "createdAt",
            u.full_name as "authorName", u.username as "authorUsername",
            p.name as "productName", p.slug as "productSlug",
            s.store_name as "sellerName",
            (select count(*)::int from review_reports rr
             where rr.review_id = r.id and rr.status = 'pending') as "reportCount"
     from reviews r
     join users u on u.id = r.user_id
     join products p on p.id = r.product_id
     join sellers s on s.id = p.seller_id
     ${where}
     order by r.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count
     from reviews r
     join users u on u.id = r.user_id
     join products p on p.id = r.product_id
     ${where}`,
    countParams,
  );

  return {
    items: rows,
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export type ReviewReportItem = {
  id: string;
  reason: string;
  status: string;
  createdAt: string;
  reporterName: string;
  reviewId: string;
  reviewRating: number;
  reviewComment: string;
  reviewStatus: string;
  productName: string;
  productSlug: string;
};

export async function listReviewReports(
  status = "pending",
): Promise<ReviewReportItem[]> {
  return sqlClient.unsafe<ReviewReportItem[]>(
    `select rr.id, rr.reason, rr.status, rr.created_at as "createdAt",
            u.full_name as "reporterName",
            r.id as "reviewId", r.rating as "reviewRating",
            r.comment as "reviewComment", r.status as "reviewStatus",
            p.name as "productName", p.slug as "productSlug"
     from review_reports rr
     join users u on u.id = rr.reported_by
     join reviews r on r.id = rr.review_id
     join products p on p.id = r.product_id
     where rr.status = $1
     order by rr.created_at desc
     limit 50`,
    [status],
  );
}
