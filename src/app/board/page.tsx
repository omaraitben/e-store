import type { Metadata } from "next";
import Link from "next/link";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import {
  getModerationStats,
  listModerationReviews,
  listReviewReports,
} from "@/lib/moderation";
import { normalizePagination } from "@/lib/http";
import { formatDateTime } from "@/lib/format";
import { moderateReviewAction, resolveReportAction } from "@/app/actions/reviews";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Stars } from "@/components/products/product-card";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  StatCard,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Moderation board" };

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

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.reviewsView);
  const params = await searchParams;
  const tab = single(params.tab) === "reports" ? "reports" : "reviews";
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "10",
  });
  const status = single(params.status);
  const q = single(params.q);

  const [stats, reviews, reports] = await Promise.all([
    getModerationStats(),
    tab === "reviews"
      ? listModerationReviews({
          page,
          pageSize,
          status: status || undefined,
          q: q || undefined,
        })
      : Promise.resolve(null),
    tab === "reports" ? listReviewReports("pending") : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Moderation board"
        description="Approve, reject or hide reviews and resolve customer reports."
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Pending reviews" value={stats.pendingReviews} />
        <StatCard label="Pending reports" value={stats.pendingReports} />
        <StatCard label="Approved" value={stats.approvedReviews} />
        <StatCard label="Rejected" value={stats.rejectedReviews} />
      </div>

      <div className="flex gap-2">
        <Link
          href="/board"
          className={buttonClass(tab === "reviews" ? "primary" : "secondary", "sm")}
        >
          Reviews
        </Link>
        <Link
          href="/board?tab=reports"
          className={buttonClass(tab === "reports" ? "primary" : "secondary", "sm")}
        >
          Reports {stats.pendingReports > 0 ? `(${stats.pendingReports})` : ""}
        </Link>
      </div>

      {tab === "reviews" ? (
        <>
          <Card className="p-4">
            <form className="flex flex-wrap items-end gap-3" action="/board">
              <div className="min-w-48 flex-1">
                <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
                  Search
                </label>
                <input
                  id="q"
                  name="q"
                  defaultValue={q}
                  placeholder="Product, author or comment"
                  className={inputClass}
                />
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

          {!reviews || reviews.items.length === 0 ? (
            <EmptyState
              title="No reviews found"
              description="Reviews submitted by customers will appear here for moderation."
            />
          ) : (
            <>
              <div className="space-y-3">
                {reviews.items.map((review) => (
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
                          {review.authorName} (@{review.authorUsername}) ·{" "}
                          {formatDateTime(review.createdAt)}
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

                    <ActionForm action={moderateReviewAction} className="mt-4">
                      <input type="hidden" name="reviewId" value={review.id} />
                      <div className="grid gap-3 sm:grid-cols-[150px_1fr_auto] sm:items-end">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Action
                          </label>
                          <select name="action" className={inputClass} defaultValue="approve">
                            <option value="approve">Approve</option>
                            <option value="reject">Reject</option>
                            <option value="hide">Hide</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Reason (optional)
                          </label>
                          <input name="reason" className={inputClass} maxLength={1000} />
                        </div>
                        <SubmitButton variant="secondary">Apply</SubmitButton>
                      </div>
                    </ActionForm>
                  </Card>
                ))}
              </div>
              <Pagination basePath="/board" searchParams={params} pagination={reviews.pagination} />
            </>
          )}
        </>
      ) : (
        <>
          {reports.length === 0 ? (
            <EmptyState
              title="No pending reports"
              description="Review reports submitted by customers will appear here."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <Card key={report.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Badge tone="bg-rose-50 text-rose-700 ring-rose-200">
                        Report pending
                      </Badge>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {report.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        Reported by {report.reporterName} ·{" "}
                        {formatDateTime(report.createdAt)}
                      </p>
                    </div>
                    <Stars rating={report.reviewRating} />
                  </div>
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Review
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{report.reviewComment}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Review status: {report.reviewStatus}
                    </p>
                  </div>
                  <p className="mt-3 text-sm">
                    <span className="font-semibold text-slate-800">Report reason: </span>
                    <span className="text-slate-700">{report.reason}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <form action={resolveReportAction}>
                      <input type="hidden" name="reportId" value={report.id} />
                      <input type="hidden" name="resolution" value="reviewed" />
                      <button type="submit" className={buttonClass("primary", "sm")}>
                        Mark reviewed
                      </button>
                    </form>
                    <form action={resolveReportAction}>
                      <input type="hidden" name="reportId" value={report.id} />
                      <input type="hidden" name="resolution" value="dismissed" />
                      <button type="submit" className={buttonClass("secondary", "sm")}>
                        Dismiss
                      </button>
                    </form>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
