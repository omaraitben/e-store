import type { Metadata } from "next";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { getPlatformAnalytics } from "@/lib/admin";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import {
  Card,
  EmptyState,
  PageHeader,
  StatCard,
} from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Analytics" };

export default async function AdminAnalyticsPage() {
  await requirePermission(PERMISSIONS.analyticsView);
  const { totals, ordersByDay, topSellers } = await getPlatformAnalytics();
  const maxRevenue = Math.max(
    1,
    ...ordersByDay.map((entry) => Number(entry.revenue)),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform analytics"
        description="Orders from the last 30 days and lifetime seller revenue."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Completed revenue" value={formatMoney(totals?.totalRevenue ?? "0")} />
        <StatCard label="Orders" value={totals?.totalOrders ?? 0} />
        <StatCard label="Active sellers" value={totals?.sellers ?? 0} />
        <StatCard label="Users" value={totals?.customers ?? 0} />
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold text-slate-900">Orders in the last 30 days</h2>
        {ordersByDay.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No orders in this period" />
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {ordersByDay.map((entry) => (
              <div
                key={entry.day}
                className="grid grid-cols-[90px_1fr_130px] items-center gap-3 text-xs"
              >
                <span className="text-slate-500">{formatDate(entry.day)}</span>
                <div className="h-5 overflow-hidden rounded bg-slate-100">
                  <div
                    className="h-full rounded bg-slate-800"
                    style={{
                      width: `${Math.max(4, (Number(entry.revenue) / maxRevenue) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-right text-slate-700">
                  {entry.orders} order(s) · {formatMoney(entry.revenue)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="text-base font-bold text-slate-900">Top sellers</h2>
          <p className="text-xs text-slate-500">By delivered seller-order revenue.</p>
        </div>
        {topSellers.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No delivered seller orders yet" />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {topSellers.map((seller) => (
              <div
                key={seller.storeName}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <p className="text-sm font-medium text-slate-800">{seller.storeName}</p>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-slate-500">{seller.orders} order(s)</span>
                  <span className="font-semibold text-slate-900">
                    {formatMoney(seller.revenue)}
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
