import type { Metadata } from "next";
import Link from "next/link";

import { requireUser } from "@/lib/auth/guards";
import { listCustomerOrders } from "@/lib/order-queries";
import { EmptyState, PageHeader, Badge } from "@/components/ui/primitives";
import { Pagination } from "@/components/ui/pagination";
import { buttonClass } from "@/components/ui/button";
import { normalizePagination } from "@/lib/http";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import { STATUS_LABELS, statusTone } from "@/lib/orders";

export const metadata: Metadata = { title: "My orders" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/orders");
  const params = await searchParams;
  const pageInput = normalizePagination({
    page: single(params.page),
    pageSize: "10",
  });

  const result = await listCustomerOrders(
    user.id,
    pageInput.page,
    pageInput.pageSize,
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="My orders"
        description="Track your parent order and each seller order"
      />

      {result.items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No orders yet"
            description="Your orders will appear here after checkout."
            action={
              <Link href="/products" className={buttonClass("primary", "md")}>
                Start shopping
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            {result.items.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-semibold text-slate-900">
                      {order.reference}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(order.createdAt)} · {order.sellerOrderCount} seller
                      order{order.sellerOrderCount === 1 ? "" : "s"} ·{" "}
                      {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={statusTone(order.status)}>
                      {STATUS_LABELS[order.status] ?? order.status}
                    </Badge>
                    <span className="text-base font-bold text-slate-900">
                      {formatMoney(order.total)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-8">
            <Pagination
              basePath="/orders"
              searchParams={params}
              pagination={result.pagination}
            />
          </div>
        </>
      )}
    </div>
  );
}
