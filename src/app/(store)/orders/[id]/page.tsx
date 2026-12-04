import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireUser } from "@/lib/auth/guards";
import {
  getCustomerOrderDetail,
  getOrderStatusHistory,
} from "@/lib/order-queries";
import { Alert, Badge, Card, PageHeader } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { WhatsAppButton } from "@/components/orders/whatsapp-button";
import { cancelSellerOrderAction } from "@/app/actions/orders";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/format";
import {
  CUSTOMER_CANCELLABLE_STATUSES,
  STATUS_LABELS,
  statusTone,
  type SellerOrderStatus,
} from "@/lib/orders";

export const metadata: Metadata = { title: "Order details" };

function describeAttributes(attributes: Record<string, unknown>) {
  const entries = Object.entries(attributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(", ");
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { id } = await params;
  const { placed } = await searchParams;
  const user = await requireUser(`/orders/${id}`);

  const order = await getCustomerOrderDetail(user.id, id);
  if (!order) notFound();

  const history = await getOrderStatusHistory(order.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4">
        <Link href="/orders" className="text-sm font-medium text-teal-700 hover:text-teal-800">
          ← Back to orders
        </Link>
      </div>

      {placed === "1" ? (
        <div className="mb-4">
          <Alert tone="success">
            Order placed. Open each seller&apos;s WhatsApp conversation below and
            send the prepared message. The seller still has to confirm the order
            in their dashboard.
          </Alert>
        </div>
      ) : null}

      <PageHeader
        title={order.reference}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        action={
          <Badge tone={statusTone(order.status)}>
            {STATUS_LABELS[order.status] ?? order.status}
          </Badge>
        }
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {order.sellerOrders.map((sellerOrder) => {
            const status = sellerOrder.status as SellerOrderStatus;
            const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(status);
            return (
              <Card key={sellerOrder.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {sellerOrder.storeName}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {sellerOrder.reference}
                    </p>
                  </div>
                  <Badge tone={statusTone(sellerOrder.status)}>
                    {STATUS_LABELS[sellerOrder.status] ?? sellerOrder.status}
                  </Badge>
                </div>

                <div className="divide-y divide-slate-100">
                  {sellerOrder.items.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-3 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          {item.productId ? (
                            <Link href={`/products`} className="hover:text-teal-800">
                              {item.productName}
                            </Link>
                          ) : (
                            item.productName
                          )}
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

                <div className="space-y-3 border-t border-slate-100 px-4 py-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Seller subtotal</span>
                    <span className="font-semibold text-slate-900">
                      {formatMoney(sellerOrder.subtotal)}
                    </span>
                  </div>
                  {sellerOrder.rejectedReason ? (
                    <p className="text-xs text-rose-600">
                      Reason: {sellerOrder.rejectedReason}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    {!["cancelled", "rejected"].includes(status) ? (
                      <WhatsAppButton
                        href={sellerOrder.whatsappLink}
                        sellerOrderId={sellerOrder.id}
                      />
                    ) : null}
                    {sellerOrder.whatsappInitiatedAt ? (
                      <span className="text-xs text-slate-500">
                        WhatsApp opened {formatDateTime(sellerOrder.whatsappInitiatedAt)}
                      </span>
                    ) : null}
                  </div>

                  {canCancel ? (
                    <details>
                      <summary className="cursor-pointer text-xs font-medium text-rose-600 hover:text-rose-700">
                        Cancel this seller order
                      </summary>
                      <ActionForm action={cancelSellerOrderAction} className="mt-2">
                        <input type="hidden" name="sellerOrderId" value={sellerOrder.id} />
                        <textarea
                          name="reason"
                          rows={2}
                          placeholder="Reason (optional)"
                          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                        />
                        <SubmitButton variant="danger" className="text-xs" pendingLabel="Cancelling...">
                          Confirm cancellation
                        </SubmitButton>
                      </ActionForm>
                    </details>
                  ) : (
                    <p className="text-xs text-slate-500">
                      This seller order can no longer be cancelled from the app.
                    </p>
                  )}
                </div>
              </Card>
            );
          })}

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

        <aside className="h-fit space-y-4">
          <Card className="p-4">
            <h2 className="text-base font-bold text-slate-900">Order summary</h2>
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
            <Link href="/account/reviews" className={buttonClass("secondary", "sm", "mt-4 w-full")}>
              Review delivered items
            </Link>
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
