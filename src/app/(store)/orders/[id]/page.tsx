import { notFound } from "next/navigation";

import { cancelOrderAction } from "@/app/actions/store";
import { ClearCartEffect } from "@/components/cart/clear-cart-effect";
import { WhatsAppButton } from "@/components/orders/whatsapp-button";
import { Badge } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { getAdminUser, requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { getOrder } from "@/lib/store";
import { buildOrderMessage, buildWhatsAppLink } from "@/lib/whatsapp";

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { id } = await params;
  const { placed } = await searchParams;
  const user = await requireUser("/orders");
  const order = await getOrder(id);
  if (!order) notFound();
  if (user.role !== "admin" && order.customerEmail !== user.email) notFound();

  const admin = await getAdminUser();
  const whatsappHref =
    admin?.whatsapp && user.role !== "admin"
      ? buildWhatsAppLink(admin.whatsapp, buildOrderMessage(order))
      : null;

  const customerWhatsappHref =
    user.role === "admin" && admin?.whatsapp
      ? buildWhatsAppLink(
          order.phone,
          `Hello ${order.customerName}, about your order ${order.id.slice(0, 8)} (status: ${order.status}).`,
        )
      : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {placed ? <ClearCartEffect /> : null}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-slate-900">
          Order #{order.id.slice(0, 8)}
        </h1>
        <Badge tone="bg-sky-50 text-sky-700 ring-sky-200">{order.status}</Badge>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Placed {formatDateTime(order.createdAt)}
        {placed ? " — thank you! Confirm it on WhatsApp below." : ""}
      </p>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Items</h2>
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {order.items.map((i) => (
            <li key={i.productId} className="flex justify-between py-2">
              <span>
                {i.name} × {i.quantity}
              </span>
              <span>{formatMoney(i.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(order.subtotal)}</span></div>
          <div className="flex justify-between"><span>Delivery</span><span>{formatMoney(order.deliveryFee)}</span></div>
          <div className="flex justify-between font-bold text-slate-900"><span>Total</span><span>{formatMoney(order.total)}</span></div>
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Delivery</h2>
        <p className="mt-2 text-sm text-slate-700">
          {order.customerName} · {order.phone}
          <br />
          {order.address}, {order.city}
          {order.notes ? <><br />Note: {order.notes}</> : null}
        </p>
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {whatsappHref ? (
          <WhatsAppButton href={whatsappHref} label="Confirm on WhatsApp (store)" />
        ) : null}
        {customerWhatsappHref ? (
          <WhatsAppButton href={customerWhatsappHref} label="Message customer on WhatsApp" />
        ) : null}
        {order.status === "pending" ? (
          <form action={cancelOrderAction}>
            <input type="hidden" name="orderId" value={order.id} />
            <button type="submit" className={buttonClass("danger", "md")}>
              Cancel order
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
