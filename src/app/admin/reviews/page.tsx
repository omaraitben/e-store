import { Check, Trash2, X } from "lucide-react";

import { moderateReviewAction } from "@/app/actions/admin";
import { Badge, PageHeader } from "@/components/ui/primitives";
import { formatDate } from "@/lib/format";
import { listProducts, listReviews } from "@/lib/store";

export const metadata = { title: "Admin reviews" };

export default async function AdminReviewsPage() {
  const [reviews, products] = await Promise.all([
    listReviews(),
    listProducts(),
  ]);
  const productName = (id: string) =>
    products.find((p) => p.id === id)?.name ?? "Unknown product";

  const renderRow = (r: (typeof reviews)[number]) => (
    <li key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-slate-900">{r.title}</span>
        <span className="text-amber-600">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
        {r.approved ? (
          <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-200">Approved</Badge>
        ) : (
          <Badge tone="bg-amber-50 text-amber-700 ring-amber-200">Pending</Badge>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-700">{r.body}</p>
      <p className="mt-1 text-xs text-slate-500">
        {r.authorName} · {productName(r.productId)} · {formatDate(r.createdAt)}
      </p>
      <div className="mt-3 flex gap-2">
        {!r.approved ? (
          <form action={moderateReviewAction}>
            <input type="hidden" name="reviewId" value={r.id} />
            <input type="hidden" name="action" value="approve" />
            <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">
              <Check className="h-4 w-4" /> Approve
            </button>
          </form>
        ) : (
          <form action={moderateReviewAction}>
            <input type="hidden" name="reviewId" value={r.id} />
            <input type="hidden" name="action" value="reject" />
            <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
              <X className="h-4 w-4" /> Hide
            </button>
          </form>
        )}
        <form action={moderateReviewAction}>
          <input type="hidden" name="reviewId" value={r.id} />
          <input type="hidden" name="action" value="delete" />
          <button type="submit" className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold text-rose-600 hover:bg-rose-50">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </form>
      </div>
    </li>
  );

  const pending = reviews.filter((r) => !r.approved);
  const approved = reviews.filter((r) => r.approved);

  return (
    <div>
      <PageHeader title="Reviews" description="Only approved reviews are shown in the store." />
      <section className="mt-6">
        <h2 className="font-semibold text-slate-900">Pending ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Nothing pending.</p>
        ) : (
          <ul className="mt-3 space-y-3">{pending.map(renderRow)}</ul>
        )}
      </section>
      <section className="mt-8">
        <h2 className="font-semibold text-slate-900">Approved ({approved.length})</h2>
        {approved.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No approved reviews yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">{approved.map(renderRow)}</ul>
        )}
      </section>
    </div>
  );
}
