import Link from "next/link";

import { Badge, EmptyState } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { listOrders } from "@/lib/store";

export const metadata = { title: "My orders" };

const statusTone: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-sky-50 text-sky-700 ring-sky-200",
  shipped: "bg-violet-50 text-violet-700 ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default async function OrdersPage() {
  const user = await requireUser("/orders");
  const orders =
    user.role === "admin"
      ? await listOrders()
      : await listOrders(user.email);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">My orders</h1>
      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No orders yet"
            description="Your orders will appear here after checkout."
            action={
              <Link href="/products" className={buttonClass("primary", "md")}>
                Browse products
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/orders/${o.id}`}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-600"
              >
                <span className="font-mono text-sm font-semibold text-slate-900">
                  #{o.id.slice(0, 8)}
                </span>
                <span className="text-sm text-slate-500">
                  {formatDateTime(o.createdAt)}
                </span>
                <span className="text-sm text-slate-600">
                  {o.items.reduce((n, i) => n + i.quantity, 0)} item(s)
                </span>
                <span className="ml-auto font-bold text-slate-900">
                  {formatMoney(o.total)}
                </span>
                <Badge tone={statusTone[o.status] ?? statusTone.pending}>
                  {o.status}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
