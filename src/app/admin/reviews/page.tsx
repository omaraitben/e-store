import type { Metadata } from "next";
import Link from "next/link";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { listModerationReviews } from "@/lib/moderation";
import { normalizePagination } from "@/lib/http";
import { formatDateTime } from "@/lib/format";
import { moderateReviewAction } from "@/app/actions/reviews";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Stars } from "@/components/products/product-card";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Reviews" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function statusTone(status: string) {
  switch (status) {
    case "approved":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "rejected":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    case "hidden":
      return "bg-slate-100 text-slate-600 ring-slate-200";
    default:
      return "bg-amber-50 text-amber-700 ring-amber-200";
  }
}

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.reviewsModerate);
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "15",
  });
  const q = single(params.q);
  const status = single(params.status);

  const result = await listModerationReviews({
    page,
    pageSize,
    q: q || undefined,
    status: status || undefined,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reviews"
        description="Moderate customer reviews and keep the marketplace trustworthy."
        action={
          <Link href="/board?tab=reports" className={buttonClass("secondary", "md")}>
            View reports
          </Link>
        }
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/admin/reviews">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input id="q" name="q" defaultValue={q} className={inputClass} />
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-600">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className={inputClass}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <button type="submit" className={buttonClass("secondary", "md")}>
            Filter
          </button>
        </form>
      </Card>

      {result.items.length === 0 ? (
        <EmptyState title="No reviews found" />
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((review) => (
              <Card key={review.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Stars rating={review.rating} />
                      <Badge tone={statusTone(review.status)}>{review.status}</Badge>
                      {review.reportCount > 0 ? (
                        <Badge tone="bg-rose-50 text-rose-700 ring-rose-200">
                          {review.reportCount} report(s)
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {review.title || "Untitled review"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {review.productName} · {review.sellerName} · by{" "}
                      {review.authorName} · {formatDateTime(review.createdAt)}
                    </p>
                  </div>
                  <Link
                    href={`/products/${review.productSlug}`}
                    className="text-xs font-medium text-teal-700 hover:text-teal-800"
                  >
                    View product
                  </Link>
                </div>
                <p className="mt-2 text-sm text-slate-700">{review.comment}</p>
                <ActionForm action={moderateReviewAction} className="mt-3">
                  <input type="hidden" name="reviewId" value={review.id} />
                  <div className="grid gap-3 sm:grid-cols-[150px_1fr_auto] sm:items-end">
                    <select name="action" className={inputClass} defaultValue="approve">
                      <option value="approve">Approve</option>
                      <option value="reject">Reject</option>
                      <option value="hide">Hide</option>
                    </select>
                    <input name="reason" placeholder="Reason (optional)" className={inputClass} />
                    <SubmitButton variant="secondary">Apply</SubmitButton>
                  </div>
                </ActionForm>
              </Card>
            ))}
          </div>
          <Pagination
            basePath="/admin/reviews"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
