import { notFound } from "next/navigation";

import { updateOrderStatusAction } from "@/app/actions/admin";
import { WhatsAppButton } from "@/components/orders/whatsapp-button";
import { PageHeader, inputClass } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { getOrder } from "@/lib/store";
import { ORDER_STATUSES } from "@/lib/types";
import { buildOrderMessage, buildWhatsAppLink } from "@/lib/whatsapp";

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  return (
    <div>
      <PageHeader
        title={`Order #${order.id.slice(0, 8)}`}
        description={`Placed ${formatDateTime(order.createdAt)} by ${order.customerName} (${order.customerEmail})`}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Items</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {order.items.map((i) => (
              <li key={i.productId} className="flex justify-between py-2">
                <span>{i.name} × {i.quantity}</span>
                <span>{formatMoney(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(order.subtotal)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>{formatMoney(order.deliveryFee)}</span></div>
            <div className="flex justify-between font-bold text-slate-900"><span>Total</span><span>{formatMoney(order.total)}</span></div>
          </div>
          <p className="mt-4 text-sm text-slate-700">
            <span className="font-medium text-slate-500">Delivery:</span>{" "}
            {order.address}, {order.city} · {order.phone}
            {order.notes ? <><br /><span className="font-medium text-slate-500">Note:</span> {order.notes}</> : null}
          </p>
        </section>

        <aside className="h-fit space-y-4">
          <form
            action={updateOrderStatusAction}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <input type="hidden" name="orderId" value={order.id} />
            <label className="block text-sm font-medium text-slate-700" htmlFor="status">
              Order status
            </label>
            <select id="status" name="status" defaultValue={order.status} className={`${inputClass} mt-2`}>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button type="submit" className={`${buttonClass("primary", "md")} mt-3 w-full`}>
              Update status
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">WhatsApp</h2>
            <p className="mt-1 text-sm text-slate-500">
              Message the customer about this order.
            </p>
            <div className="mt-3">
              <WhatsAppButton
                href={buildWhatsAppLink(order.phone, buildOrderMessage(order))}
                label="Message customer"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
