import Link from "next/link";

import { PageHeader, StatCard } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { listOrders, listProducts, listReviews } from "@/lib/store";

export const metadata = { title: "Admin dashboard" };

export default async function AdminDashboardPage() {
  const [products, orders, reviews] = await Promise.all([
    listProducts(),
    listOrders(),
    listReviews(),
  ]);

  const revenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const pendingReviews = reviews.filter((r) => !r.approved).length;
  const lowStock = products.filter((p) => p.stock <= 5).length;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="You are the single admin and seller of this store. Products, orders and reviews live in Google Sheets."
        action={
          <Link href="/admin/products/new" className={buttonClass("primary", "md")}>
            New product
          </Link>
        }
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Products" value={products.length} hint={`${products.filter((p) => p.active).length} active`} />
        <StatCard label="Orders" value={orders.length} hint={`${pendingOrders} pending`} />
        <StatCard label="Revenue (excl. cancelled)" value={formatMoney(revenue)} />
        <StatCard label="Pending reviews" value={pendingReviews} hint={`${lowStock} low-stock products`} />
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Recent orders</h2>
        {orders.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No orders yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-2">
                <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-teal-700 hover:underline">
                  #{o.id.slice(0, 8)}
                </Link>
                <span className="text-slate-600">{o.customerName}</span>
                <span className="ml-auto font-semibold">{formatMoney(o.total)}</span>
                <span className="text-slate-500">{o.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
