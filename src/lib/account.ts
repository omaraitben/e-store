import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";

export type AccountStats = {
  orderCount: number;
  deliveredCount: number;
  reviewCount: number;
  addressCount: number;
  unreadNotifications: number;
};

export async function getAccountStats(userId: string): Promise<AccountStats> {
  const [row] = await sqlClient.unsafe<AccountStats[]>(
    `select
      (select count(*)::int from orders where user_id = $1) as "orderCount",
      (select count(*)::int from orders where user_id = $1 and status = 'completed') as "deliveredCount",
      (select count(*)::int from reviews where user_id = $1) as "reviewCount",
      (select count(*)::int from user_addresses where user_id = $1) as "addressCount",
      (select count(*)::int from notifications where user_id = $1 and is_read = false) as "unreadNotifications"`,
    [userId],
  );
  return (
    row ?? {
      orderCount: 0,
      deliveredCount: 0,
      reviewCount: 0,
      addressCount: 0,
      unreadNotifications: 0,
    }
  );
}

export type ReviewableItem = {
  orderItemId: string;
  productName: string;
  productSlug: string | null;
  imageUrl: string | null;
  reference: string;
  deliveredAt: string;
};

export async function listReviewableItems(
  userId: string,
): Promise<ReviewableItem[]> {
  return sqlClient.unsafe<ReviewableItem[]>(
    `select soi.id as "orderItemId",
            soi.product_name_snapshot as "productName",
            p.slug as "productSlug",
            (select image_url from product_images pi where pi.product_id = p.id
             order by pi.is_primary desc, pi.position asc limit 1) as "imageUrl",
            so.order_reference as reference,
            so.updated_at as "deliveredAt"
     from seller_order_items soi
     join seller_orders so on so.id = soi.seller_order_id
     join orders o on o.id = so.order_id
     left join products p on p.id = soi.product_id
     where o.user_id = $1 and so.status = 'delivered'
       and soi.product_id is not null
       and not exists (select 1 from reviews r where r.order_item_id = soi.id)
     order by so.updated_at desc
     limit 50`,
    [userId],
  );
}

export type UserReviewItem = {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  status: string;
  createdAt: string;
  productName: string | null;
  productSlug: string | null;
};

export async function listUserReviews(
  userId: string,
  page: number,
  pageSize: number,
): Promise<{ items: UserReviewItem[]; pagination: Pagination }> {
  const offset = (page - 1) * pageSize;
  const rows = await sqlClient.unsafe<UserReviewItem[]>(
    `select r.id, r.rating, r.title, r.comment, r.status,
            r.created_at as "createdAt",
            p.name as "productName", p.slug as "productSlug"
     from reviews r
     left join products p on p.id = r.product_id
     where r.user_id = $1
     order by r.created_at desc
     limit $2 offset $3`,
    [userId, pageSize, offset],
  );
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from reviews where user_id = $1`,
    [userId],
  );
  return {
    items: rows,
    pagination: buildPagination(page, pageSize, Number(countRows[0]?.count ?? 0)),
  };
}

export type NotificationItem = {
  id: string;
  title: string;
  message: string;
  notificationType: string;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  isRead: boolean;
  createdAt: string;
};

export async function listNotifications(
  userId: string,
  options: { page: number; pageSize: number; unreadOnly?: boolean },
): Promise<{ items: NotificationItem[]; pagination: Pagination }> {
  const offset = (options.page - 1) * options.pageSize;
  const filter = options.unreadOnly ? "and is_read = false" : "";
  const rows = await sqlClient.unsafe<NotificationItem[]>(
    `select id, title, message, notification_type as "notificationType",
            related_entity_type as "relatedEntityType",
            related_entity_id as "relatedEntityId",
            is_read as "isRead", created_at as "createdAt"
     from notifications
     where user_id = $1 ${filter}
     order by created_at desc
     limit $2 offset $3`,
    [userId, options.pageSize, offset],
  );
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from notifications where user_id = $1 ${filter}`,
    [userId],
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

export async function getUnreadNotificationCount(userId: string) {
  const [row] = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from notifications where user_id = $1 and is_read = false`,
    [userId],
  );
  return Number(row?.count ?? 0);
}
