import Link from "next/link";

import { Badge, PageHeader } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { listOrders } from "@/lib/store";

export const metadata = { title: "Admin orders" };

const tone: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-sky-50 text-sky-700 ring-sky-200",
  shipped: "bg-violet-50 text-violet-700 ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const all = await listOrders();
  const orders = status ? all.filter((o) => o.status === status) : all;

  return (
    <div>
      <PageHeader title="Orders" description="All orders from the Orders tab of the Google Sheet." />

      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        {["", "pending", "confirmed", "shipped", "delivered", "cancelled"].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/admin/orders?status=${s}` : "/admin/orders"}
            className={
              (status ?? "") === s
                ? "rounded-full bg-teal-700 px-3.5 py-1.5 font-semibold text-white"
                : "rounded-full bg-white px-3.5 py-1.5 font-medium text-slate-700 ring-1 ring-slate-300 hover:ring-teal-600"
            }
          >
            {s || "All"}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No orders{status ? ` with status "${status}"` : ""} yet.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/admin/orders/${o.id}`}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-teal-600"
              >
                <span className="font-mono font-semibold text-slate-900">#{o.id.slice(0, 8)}</span>
                <span className="text-sm text-slate-600">{o.customerName}</span>
                <span className="text-sm text-slate-400">{o.city}</span>
                <span className="text-sm text-slate-500">{formatDateTime(o.createdAt)}</span>
                <span className="ml-auto font-bold text-slate-900">{formatMoney(o.total)}</span>
                <Badge tone={tone[o.status] ?? tone.pending}>{o.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
