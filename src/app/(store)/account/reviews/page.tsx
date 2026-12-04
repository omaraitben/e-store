import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareText, PenLine, Star } from "lucide-react";

import { requireUser } from "@/lib/auth/guards";
import { listReviewableItems, listUserReviews } from "@/lib/account";
import { normalizePagination } from "@/lib/http";
import { formatDate } from "@/lib/format";
import { submitReviewAction } from "@/app/actions/reviews";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Stars } from "@/components/products/product-card";
import { StarRatingInput } from "@/components/reviews/star-rating";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "My reviews" };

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

export default async function AccountReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/account/reviews");
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "10",
  });

  const [reviewable, reviews] = await Promise.all([
    listReviewableItems(user.id),
    listUserReviews(user.id, page, pageSize),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My reviews"
        description="Reviews are published after moderation."
      />

      <section>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          Waiting for your review
        </h2>
        {reviewable.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="Nothing to review"
              description="Delivered items you have not reviewed yet will appear here."
            />
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {reviewable.map((item) => (
              <Card
                key={item.orderItemId}
                className="animate-fade-up p-4"
              >
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl ?? "/product-placeholder.svg"}
                    alt=""
                    className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.reference} · delivered {formatDate(item.deliveredAt)}
                    </p>
                  </div>
                </div>
                <ActionForm action={submitReviewAction} className="mt-4">
                  <input type="hidden" name="orderItemId" value={item.orderItemId} />
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <PenLine className="h-3.5 w-3.5 text-teal-600" />
                    Share your experience
                  </p>
                  <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
                    <StarRatingInput
                      idPrefix={`rating-${item.orderItemId}`}
                      defaultValue={5}
                    />
                    <div>
                      <label
                        htmlFor={`title-${item.orderItemId}`}
                        className="mb-1 block text-sm font-medium text-slate-700"
                      >
                        Title (optional)
                      </label>
                      <input
                        id={`title-${item.orderItemId}`}
                        name="title"
                        maxLength={160}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`comment-${item.orderItemId}`}
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Review
                    </label>
                    <textarea
                      id={`comment-${item.orderItemId}`}
                      name="comment"
                      required
                      minLength={3}
                      rows={3}
                      maxLength={4000}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`images-${item.orderItemId}`}
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Photos (optional, up to 3)
                    </label>
                    <input
                      id={`images-${item.orderItemId}`}
                      type="file"
                      name="images"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                    />
                  </div>
                  <SubmitButton pendingLabel="Submitting...">Submit review</SubmitButton>
                </ActionForm>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <MessageSquareText className="h-4 w-4 text-teal-700" />
          Your submitted reviews
        </h2>
        {reviews.items.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="No reviews submitted yet" />
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {reviews.items.map((review) => (
              <Card key={review.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars rating={review.rating} size="md" />
                    <Badge tone={reviewTone(review.status)}>{review.status}</Badge>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatDate(review.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {review.title || "Untitled review"}
                </p>
                <p className="text-xs text-slate-500">
                  {review.productSlug ? (
                    <Link
                      href={`/products/${review.productSlug}`}
                      className="text-teal-700 hover:text-teal-800"
                    >
                      {review.productName}
                    </Link>
                  ) : (
                    review.productName
                  )}
                </p>
                <p className="mt-2 text-sm text-slate-700">{review.comment}</p>
              </Card>
            ))}
          </div>
        )}
        <div className="mt-6">
          <Pagination
            basePath="/account/reviews"
            searchParams={params}
            pagination={reviews.pagination}
          />
        </div>
      </section>
    </div>
  );
}
