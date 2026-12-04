import type { Metadata } from "next";
import Link from "next/link";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { listAdminOrders } from "@/lib/admin";
import { normalizePagination } from "@/lib/http";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/format";
import { MAIN_ORDER_STATUSES, STATUS_LABELS, statusTone } from "@/lib/orders";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Orders" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.ordersView);
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "15",
  });
  const q = single(params.q);
  const status = single(params.status);

  const result = await listAdminOrders({
    page,
    pageSize,
    q: q || undefined,
    status: status || undefined,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Orders"
        description="Every checkout is split into seller orders; revenue is measured per seller order."
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/admin/orders">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Reference, customer name or phone"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-600">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className={inputClass}>
              <option value="">All</option>
              {MAIN_ORDER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value] ?? value}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={buttonClass("secondary", "md")}>
            Filter
          </button>
        </form>
      </Card>

      {result.items.length === 0 ? (
        <EmptyState title="No orders found" />
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100">
              {result.items.map((order) => (
                <Link
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-slate-900">
                      {order.reference}
                    </p>
                    <p className="text-xs text-slate-500">
                      {order.customerName} · {order.customerPhone} ·{" "}
                      {order.sellerOrderCount} seller order(s) · {order.itemCount} item(s) ·{" "}
                      {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={statusTone(order.status)}>
                      {STATUS_LABELS[order.status] ?? order.status}
                    </Badge>
                    <span className="text-sm font-bold text-slate-900">
                      {formatMoney(order.total)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </Card>
          <Pagination
            basePath="/admin/orders"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
