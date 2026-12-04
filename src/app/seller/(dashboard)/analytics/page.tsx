import type { Metadata } from "next";

import { requireSeller } from "@/lib/auth/guards";
import { getSellerAnalytics } from "@/lib/seller";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import {
  Card,
  EmptyState,
  PageHeader,
  StatCard,
} from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Seller analytics" };

export default async function SellerAnalyticsPage() {
  const { seller } = await requireSeller();
  const { revenueByDay, topProducts } = await getSellerAnalytics(seller.id);

  const totalRevenue = revenueByDay.reduce(
    (total, entry) => total + Number(entry.revenue),
    0,
  );
  const totalOrders = revenueByDay.reduce(
    (total, entry) => total + entry.orders,
    0,
  );
  const maxRevenue = Math.max(
    1,
    ...revenueByDay.map((entry) => Number(entry.revenue)),
  );
  const bestDay = [...revenueByDay].sort(
    (a, b) => Number(b.revenue) - Number(a.revenue),
  )[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics"
        description="Delivered seller orders from the last 30 days. Revenue excludes the parent delivery fee."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Delivered revenue" value={formatMoney(totalRevenue)} />
        <StatCard label="Delivered orders" value={totalOrders} />
        <StatCard
          label="Best day"
          value={bestDay ? formatMoney(bestDay.revenue) : "—"}
          hint={bestDay ? formatDate(bestDay.day) : "No delivered orders yet"}
        />
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold text-slate-900">Revenue by day</h2>
        {revenueByDay.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No revenue yet"
              description="Delivered orders will populate this chart."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {revenueByDay.map((entry) => (
              <div key={entry.day} className="grid grid-cols-[90px_1fr_90px] items-center gap-3 text-xs">
                <span className="text-slate-500">{formatDate(entry.day)}</span>
                <div className="h-5 overflow-hidden rounded bg-slate-100">
                  <div
                    className="h-full rounded bg-teal-600"
                    style={{
                      width: `${Math.max(
                        4,
                        (Number(entry.revenue) / maxRevenue) * 100,
                      )}%`,
                    }}
                  />
                </div>
                <span className="text-right font-semibold text-slate-800">
                  {formatMoney(entry.revenue)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="text-base font-bold text-slate-900">Top products</h2>
          <p className="text-xs text-slate-500">By units sold in delivered orders.</p>
        </div>
        {topProducts.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No sales yet" />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {topProducts.map((product) => (
              <div
                key={product.name}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <p className="text-sm font-medium text-slate-800">{product.name}</p>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-slate-500">{product.quantity} sold</span>
                  <span className="font-semibold text-slate-900">
                    {formatMoney(product.revenue)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
