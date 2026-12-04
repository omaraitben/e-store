import type { Metadata } from "next";

import { requireSeller } from "@/lib/auth/guards";
import { listSellerReviews } from "@/lib/seller";
import { normalizePagination } from "@/lib/http";
import { formatDate } from "@/lib/format";
import { Stars } from "@/components/products/product-card";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
} from "@/components/ui/primitives";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Seller reviews" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function reviewTone(status: string) {
  switch (status) {
    case "approved":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "rejected":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    default:
      return "bg-amber-50 text-amber-700 ring-amber-200";
  }
}

export default async function SellerReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { seller } = await requireSeller();
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "10",
  });
  const result = await listSellerReviews(seller.id, page, pageSize);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reviews"
        description="Approved reviews are visible in the storefront. Moderation is handled by the platform team."
      />

      {result.items.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="Customers can review your products after delivery."
        />
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((review) => (
              <Card key={review.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Stars rating={review.rating} />
                      <Badge tone={reviewTone(review.status)}>{review.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {review.title || "Untitled review"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {review.productName} · by {review.authorName} ·{" "}
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-700">{review.comment}</p>
              </Card>
            ))}
          </div>
          <Pagination
            basePath="/seller/reviews"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
