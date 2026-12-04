import type { Metadata } from "next";
import Link from "next/link";

import { requireActiveSeller } from "@/lib/auth/guards";
import { listSellerOrders } from "@/lib/order-queries";
import { normalizePagination } from "@/lib/http";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import { SELLER_ORDER_STATUSES, STATUS_LABELS, statusTone } from "@/lib/orders";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Seller orders" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function SellerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { seller } = await requireActiveSeller();
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "15",
  });
  const status = single(params.status);
  const q = single(params.q);

  const result = await listSellerOrders(seller.id, {
    page,
    pageSize,
    status: status || undefined,
    q: q || undefined,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Orders"
        description="Confirm, process and deliver the seller orders assigned to you."
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/seller/orders">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Order reference, customer name or phone"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-600">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className={inputClass}>
              <option value="">All statuses</option>
              {SELLER_ORDER_STATUSES.map((value) => (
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
        <EmptyState
          title="No orders found"
          description={
            status || q
              ? "Try a different filter."
              : "New orders will appear here after customers check out."
          }
        />
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100">
              {result.items.map((order) => (
                <Link
                  key={order.id}
                  href={`/seller/orders/${order.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-slate-900">
                      {order.reference}
                    </p>
                    <p className="text-xs text-slate-500">
                      {order.customerName} · {order.itemCount} item(s) ·{" "}
                      {formatDate(order.createdAt)}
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
            basePath="/seller/orders"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
