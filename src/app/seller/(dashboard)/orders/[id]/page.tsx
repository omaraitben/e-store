import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireActiveSeller } from "@/lib/auth/guards";
import {
  getOrderStatusHistory,
  getSellerOrderDetail,
} from "@/lib/order-queries";
import { updateSellerOrderStatusAction } from "@/app/actions/orders";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Alert,
  Badge,
  Card,
  PageHeader,
} from "@/components/ui/primitives";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/format";
import { STATUS_LABELS, statusTone } from "@/lib/orders";

export const metadata: Metadata = { title: "Order details" };

function describeAttributes(attributes: Record<string, unknown>) {
  const entries = Object.entries(attributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(", ");
}

export default async function SellerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { seller } = await requireActiveSeller();
  const { id } = await params;
  const order = await getSellerOrderDetail(seller.id, id);
  if (!order) notFound();

  const history = await getOrderStatusHistory(order.parent.id);
  const nextStatuses = order.allowedTransitions.filter(
    (status) => status !== "cancelled",
  );
  const customerPhone = order.parent.customerPhone.replace(/[^\d]/g, "");
  const whatsappMessage = `Hello ${order.parent.customerName}, regarding your order ${order.reference} at ${order.storeName}.`;

  return (
    <div className="space-y-5">
      <div>
        <Link href="/seller/orders" className="text-sm font-medium text-teal-700 hover:text-teal-800">
          ← Back to orders
        </Link>
      </div>

      <PageHeader
        title={order.reference}
        description={`Placed ${formatDateTime(order.createdAt)} · parent order ${order.parent.reference}`}
        action={
          <Badge tone={statusTone(order.status)}>
            {STATUS_LABELS[order.status] ?? order.status}
          </Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="text-base font-bold text-slate-900">Items</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {item.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {describeAttributes(item.attributes)}
                      {item.sku ? ` · ${item.sku}` : ""}
                    </p>
                    <p className="text-xs text-slate-500">
                      Qty {item.quantity} × {formatMoney(item.unitPrice)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatMoney(item.subtotal)}
                  </p>
                </div>
              ))}
            </div>
            <dl className="space-y-2 border-t border-slate-100 px-4 py-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Subtotal</dt>
                <dd className="font-semibold text-slate-900">
                  {formatMoney(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Store total</dt>
                <dd className="text-base font-black text-slate-900">
                  {formatMoney(order.total)}
                </dd>
              </div>
              <p className="text-xs text-slate-500">
                Delivery is charged once on the parent order.
              </p>
            </dl>
          </Card>

          <Card className="p-4">
            <h2 className="text-base font-bold text-slate-900">Status history</h2>
            <ol className="mt-3 space-y-3">
              {history.map((entry) => (
                <li key={entry.id} className="flex gap-3 text-sm">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-600" />
                  <div>
                    <p className="font-medium text-slate-800">
                      {STATUS_LABELS[entry.newStatus] ?? entry.newStatus}
                      {entry.oldStatus ? (
                        <span className="font-normal text-slate-500">
                          {" "}from {STATUS_LABELS[entry.oldStatus] ?? entry.oldStatus}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-slate-500">
                      {entry.scope === "order" ? "Order" : entry.reference} ·{" "}
                      {formatDateTime(entry.createdAt)}
                      {entry.reason ? ` · ${entry.reason}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="p-4">
            <h2 className="text-base font-bold text-slate-900">Update status</h2>
            {nextStatuses.length === 0 ? (
              <div className="mt-3">
                <Alert tone="info">This order is closed. No further action is needed.</Alert>
              </div>
            ) : (
              <ActionForm action={updateSellerOrderStatusAction} className="mt-3">
                <input type="hidden" name="sellerOrderId" value={order.id} />
                <div>
                  <label htmlFor="status" className="mb-1 block text-sm font-medium text-slate-700">
                    New status
                  </label>
                  <select
                    id="status"
                    name="status"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    defaultValue={nextStatuses[0]}
                  >
                    {nextStatuses.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status] ?? status}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reason" className="mb-1 block text-sm font-medium text-slate-700">
                    Reason / note
                  </label>
                  <textarea
                    id="reason"
                    name="reason"
                    rows={2}
                    placeholder="Required when rejecting"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <SubmitButton>Update order</SubmitButton>
              </ActionForm>
            )}

            {order.rejectedReason ? (
              <p className="mt-3 text-xs text-rose-600">
                Reason: {order.rejectedReason}
              </p>
            ) : null}
          </Card>

          <Card className="p-4">
            <h2 className="text-base font-bold text-slate-900">Customer</h2>
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <p className="font-medium text-slate-800">{order.parent.customerName}</p>
              <p>{order.parent.customerPhone}</p>
              <p>{order.parent.deliveryAddress}</p>
              <p>{order.parent.cityName}</p>
              {order.parent.customerNote ? (
                <p className="text-xs text-slate-500">
                  Note: {order.parent.customerNote}
                </p>
              ) : null}
            </div>
            <a
              href={`https://wa.me/${customerPhone}?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex h-9 items-center justify-center rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Message customer
            </a>
          </Card>
        </aside>
      </div>
    </div>
  );
}
