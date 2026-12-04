import type { Metadata } from "next";
import Link from "next/link";

import { requireSeller } from "@/lib/auth/guards";
import { getSellerDashboardStats } from "@/lib/seller";
import { listSellerOrders } from "@/lib/order-queries";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import { STATUS_LABELS, statusTone } from "@/lib/orders";

export const metadata: Metadata = { title: "Seller dashboard" };

export default async function SellerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ applied?: string }>;
}) {
  const { seller } = await requireSeller();
  const { applied } = await searchParams;
  const [stats, recent] = await Promise.all([
    getSellerDashboardStats(seller.id),
    listSellerOrders(seller.id, { page: 1, pageSize: 5 }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${seller.storeName}`}
        description="Track orders, stock and your store performance."
        action={
          <div className="flex gap-2">
            <Link href="/seller/products/new" className={buttonClass("secondary", "md")}>
              Add product
            </Link>
            <Link href="/seller/orders" className={buttonClass("primary", "md")}>
              View orders
            </Link>
          </div>
        }
      />

      {applied === "1" ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Application submitted. You can complete your settings now; an admin
          will activate your store shortly.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Delivered revenue"
          value={formatMoney(stats.revenue)}
          hint={`${stats.deliveredOrders} delivered order(s)`}
        />
        <StatCard
          label="Pending orders"
          value={stats.pendingOrders}
          hint={`${stats.activeOrders} in progress`}
        />
        <StatCard
          label="Products"
          value={stats.productCount}
          hint={`${stats.lowStockCount} low-stock variant(s)`}
        />
        <StatCard
          label="Rating"
          value={`${stats.averageRating} / 5`}
          hint={`${stats.reviewCount} approved review(s)`}
        />
      </div>

      {stats.lowStockCount > 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">
            {stats.lowStockCount} variant(s) have 5 units or fewer in stock.
          </p>
          <Link href="/seller/products" className={buttonClass("secondary", "sm")}>
            Review products
          </Link>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-base font-bold text-slate-900">Recent orders</h2>
          <Link href="/seller/orders" className="text-sm font-medium text-teal-700 hover:text-teal-800">
            All orders
          </Link>
        </div>
        {recent.items.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No orders yet"
              description="Orders containing your products will appear here."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.items.map((order) => (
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
        )}
      </Card>

      {stats.productCount === 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Add your first product</h2>
            <p className="text-sm text-slate-600">
              List a product with at least one variant to start selling.
            </p>
          </div>
          <Link href="/seller/products/new" className={buttonClass("primary", "md")}>
            Create product
          </Link>
        </Card>
      ) : null}
    </div>
  );
}
