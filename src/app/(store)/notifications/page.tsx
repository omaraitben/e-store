import type { Metadata } from "next";
import Link from "next/link";

import { requireUser } from "@/lib/auth/guards";
import { listNotifications } from "@/lib/account";
import { normalizePagination } from "@/lib/http";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/notifications";
import {
  Card,
  EmptyState,
  PageHeader,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Notifications" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function notificationHref(
  type: string | null,
  entityId: string | null,
  seller: boolean,
) {
  if (!entityId) return null;
  switch (type) {
    case "order":
      return seller ? null : `/orders/${entityId}`;
    case "seller_order":
      return seller ? `/seller/orders/${entityId}` : null;
    case "product":
      return seller ? `/seller/products/${entityId}/edit` : null;
    case "review":
      return seller ? "/seller/reviews" : "/account/reviews";
    case "seller":
      return "/seller";
    default:
      return null;
  }
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/notifications");
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "20",
  });
  const unreadOnly = single(params.filter) === "unread";

  const result = await listNotifications(user.id, {
    page,
    pageSize,
    unreadOnly,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Notifications"
        description="Order updates, reviews and account activity."
        action={
          <form action={markAllNotificationsReadAction}>
            <button type="submit" className={buttonClass("secondary", "sm")}>
              Mark all as read
            </button>
          </form>
        }
      />

      <div className="mt-4 flex gap-2">
        <Link
          href="/notifications"
          className={buttonClass(unreadOnly ? "secondary" : "primary", "sm")}
        >
          All
        </Link>
        <Link
          href="/notifications?filter=unread"
          className={buttonClass(unreadOnly ? "primary" : "secondary", "sm")}
        >
          Unread
        </Link>
      </div>

      {result.items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No notifications"
            description={
              unreadOnly
                ? "You are all caught up."
                : "Activity on your orders and reviews will appear here."
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-2">
            {result.items.map((notification) => {
              const href = notificationHref(
                notification.relatedEntityType,
                notification.relatedEntityId,
                Boolean(user.seller),
              );
              return (
                <Card
                  key={notification.id}
                  className={
                    notification.isRead
                      ? "p-4"
                      : "border-teal-200 bg-teal-50/40 p-4"
                  }
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={
                        notification.isRead
                          ? "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-300"
                          : "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-600"
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {notification.title}
                        </p>
                        <span className="text-xs text-slate-500">
                          {formatDateTime(notification.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">
                        {notification.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        {href ? (
                          <Link
                            href={href}
                            className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                          >
                            Open
                          </Link>
                        ) : null}
                        {!notification.isRead ? (
                          <form action={markNotificationReadAction}>
                            <input
                              type="hidden"
                              name="notificationId"
                              value={notification.id}
                            />
                            <button
                              type="submit"
                              className="text-xs font-medium text-slate-500 hover:text-slate-700"
                            >
                              Mark as read
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <div className="mt-6">
            <Pagination
              basePath="/notifications"
              searchParams={params}
              pagination={result.pagination}
            />
          </div>
        </>
      )}
    </div>
  );
}
