import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { getAdminOrderDetail } from "@/lib/admin";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/format";
import { STATUS_LABELS, statusTone } from "@/lib/orders";

export const metadata: Metadata = { title: "Order details" };

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.ordersView);
  const { id } = await params;
  const order = await getAdminOrderDetail(id);
  if (!order) notFound();

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/orders" className="text-sm font-medium text-teal-700 hover:text-teal-800">
          ← Back to orders
        </Link>
      </div>

      <PageHeader
        title={order.reference}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        action={
          <Badge tone={statusTone(order.status)}>
            {STATUS_LABELS[order.status] ?? order.status}
          </Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="text-base font-bold text-slate-900">Seller orders</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {order.sellerOrders.map((sellerOrder) => (
              <div
                key={sellerOrder.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {sellerOrder.storeName}
                  </p>
                  <p className="font-mono text-xs text-slate-500">
                    {sellerOrder.reference}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={statusTone(sellerOrder.status)}>
                    {STATUS_LABELS[sellerOrder.status] ?? sellerOrder.status}
                  </Badge>
                  <span className="text-sm font-bold text-slate-900">
                    {formatMoney(sellerOrder.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <aside className="space-y-4">
          <Card className="p-4">
            <h2 className="text-base font-bold text-slate-900">Payment summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Subtotal</dt>
                <dd className="font-semibold text-slate-900">
                  {formatMoney(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Delivery</dt>
                <dd className="font-semibold text-slate-900">
                  {formatMoney(order.deliveryFee)}
                </dd>
              </div>
              {Number(order.discountAmount) > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount</dt>
                  <dd className="font-semibold">-{formatMoney(order.discountAmount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <dt className="font-semibold text-slate-800">Total</dt>
                <dd className="text-lg font-black text-slate-900">
                  {formatMoney(order.total)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-4">
            <h2 className="text-base font-bold text-slate-900">Delivery details</h2>
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <p className="font-medium text-slate-800">{order.customerName}</p>
              <p>{order.customerPhone}</p>
              <p>{order.deliveryAddress}</p>
              <p>{order.cityName}</p>
              {order.customerNote ? (
                <p className="text-xs text-slate-500">Note: {order.customerNote}</p>
              ) : null}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
