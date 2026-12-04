import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageSquareText, ShieldCheck, Store, Truck } from "lucide-react";

import { getCurrentUser } from "@/lib/auth/session";
import { recordAnalyticsEvent } from "@/lib/analytics";
import { getProductBySlug, listProducts } from "@/lib/catalog";
import {
  getReviewRatingBreakdown,
  listApprovedReviews,
} from "@/lib/reviews";
import { ProductCard, Stars } from "@/components/products/product-card";
import { ProductPurchasePanel } from "@/components/products/product-purchase-panel";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, Badge, EmptyState } from "@/components/ui/primitives";
import { reportReviewAction } from "@/app/actions/reviews";
import { formatDate } from "@/lib/format";
import { formatMoney } from "@/lib/money";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ reviewPage?: string }>;
}) {
  const { slug } = await params;
  const { reviewPage } = await searchParams;
  const product = await getProductBySlug(slug);
  if (!product || product.deletedAt) notFound();

  const user = await getCurrentUser();
  const reviewPageNumber = Math.max(1, Number(reviewPage) || 1);
  const [reviewResult, reviewBreakdown, related] = await Promise.all([
    listApprovedReviews(product.id, reviewPageNumber, 5),
    getReviewRatingBreakdown(product.id),
    product.categories[0]
      ? listProducts({
          category: product.categories[0].slug,
          sort: "newest",
          page: 1,
          pageSize: 5,
        })
      : Promise.resolve({ items: [], pagination: null }),
  ]);

  if (product.isActive && product.sellerActive) {
    await recordAnalyticsEvent({
      userId: user?.id ?? null,
      eventType: "product_view",
      entityType: "product",
      entityId: product.id,
      sellerId: product.sellerId,
    });
  }

  const available = product.isActive && product.sellerActive;
  const primaryImage = product.images[0]?.imageUrl ?? "/product-placeholder.svg";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <Link href="/products" className="hover:text-slate-800">
          Products
        </Link>
        {product.categories[0] ? (
          <>
            <span aria-hidden="true">/</span>
            <Link
              href={`/categories/${product.categories[0].slug}`}
              className="hover:text-slate-800"
            >
              {product.categories[0].name}
            </Link>
          </>
        ) : null}
        <span aria-hidden="true">/</span>
        <span className="text-slate-700">{product.name}</span>
      </nav>

      {!available ? (
        <div className="mb-4">
          <Alert tone="warning">
            This product is currently unavailable
            {!product.sellerActive ? " because the seller is inactive" : ""}.
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={primaryImage}
              alt={product.name}
              className="aspect-square w-full object-cover"
            />
          </div>
          {product.images.length > 1 ? (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {product.images.slice(0, 5).map((image) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={image.id}
                  src={image.imageUrl}
                  alt={`${product.name} preview`}
                  className="aspect-square w-full rounded-lg border border-slate-200 object-cover"
                  loading="lazy"
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {product.categories.map((category) => (
                <Link key={category.id} href={`/categories/${category.slug}`}>
                  <Badge tone="bg-slate-100 text-slate-700 ring-slate-200">
                    {category.name}
                  </Badge>
                </Link>
              ))}
              {product.isFeatured ? (
                <Badge tone="bg-teal-50 text-teal-700 ring-teal-200">Featured</Badge>
              ) : null}
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
              {product.name}
            </h1>
            <a
              href="#reviews"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-amber-50 px-2.5 py-1 text-sm ring-1 ring-inset ring-amber-200/70 transition hover:bg-amber-100"
            >
              <Stars rating={product.rating} size="md" showValue={false} />
              <span className="font-semibold text-amber-800">
                {Number(product.rating).toFixed(1)}
              </span>
              <span className="text-slate-500">
                ({product.reviewCount} review{product.reviewCount === 1 ? "" : "s"})
              </span>
            </a>
          </div>

          {available ? (
            <ProductPurchasePanel
              productId={product.id}
              basePrice={product.basePrice}
              variants={product.variants}
              isAuthenticated={Boolean(user)}
              loginNext={`/products/${product.slug}`}
            />
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Add to cart is disabled while this product is unavailable.
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                <Store className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Sold by
                </p>
                <p className="mt-0.5 text-base font-semibold text-slate-900">
                  {product.storeName}
                </p>
                {product.storeDescription ? (
                  <p className="mt-1 text-sm text-slate-600">
                    {product.storeDescription}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              Orders are confirmed by the seller in the app. WhatsApp is only a
              communication channel.
            </div>
          </div>
        </div>
      </div>

      <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Product details</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">
            {product.description}
          </p>

          {product.variants.length > 0 ? (
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-2">Option</th>
                    <th className="px-4 py-2">SKU</th>
                    <th className="px-4 py-2">Price</th>
                    <th className="px-4 py-2">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {product.variants.map((variant) => (
                    <tr key={variant.id}>
                      <td className="px-4 py-2 text-slate-700">
                        {Object.entries(variant.attributes)
                          .map(([key, value]) => `${key}: ${String(value)}`)
                          .join(", ") || "Default"}
                      </td>
                      <td className="px-4 py-2 font-mono text-xs text-slate-500">
                        {variant.sku}
                      </td>
                      <td className="px-4 py-2 font-medium text-slate-900">
                        {formatMoney(variant.effectivePrice)}
                      </td>
                      <td className="px-4 py-2 text-slate-600">
                        {variant.stockQuantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        <aside id="reviews" className="scroll-mt-24 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <MessageSquareText className="h-5 w-5 text-teal-700" />
              Reviews
            </h2>
            {user ? (
              <Link
                href="/account/reviews"
                className="text-xs font-semibold text-teal-700 transition hover:text-teal-800"
              >
                Write a review →
              </Link>
            ) : null}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-end gap-4">
              <div>
                <p className="text-4xl font-black tracking-tight text-slate-900">
                  {(reviewBreakdown.average || Number(product.rating) || 0).toFixed(1)}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  out of 5
                </p>
              </div>
              <div className="flex-1">
                <Stars
                  rating={reviewBreakdown.average || Number(product.rating) || 0}
                  size="lg"
                  showValue={false}
                />
                <p className="mt-1 text-xs text-slate-500">
                  {reviewBreakdown.total || product.reviewCount} review
                  {(reviewBreakdown.total || product.reviewCount) === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = reviewBreakdown.counts[rating as 1 | 2 | 3 | 4 | 5];
                const percent =
                  reviewBreakdown.total > 0
                    ? Math.round((count / reviewBreakdown.total) * 100)
                    : 0;
                return (
                  <div key={rating} className="flex items-center gap-2 text-[11px]">
                    <span className="w-3 font-semibold text-slate-500">{rating}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-700"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-6 text-right tabular-nums text-slate-400">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-4 flex items-start gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] leading-5 text-slate-500">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
              Only verified customers can review. New reviews appear after
              moderation.
            </p>
          </div>

          {reviewResult.items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-600">
              No approved reviews yet. Reviews appear after delivery and moderation.
            </p>
          ) : (
            <div className="space-y-3">
              {reviewResult.items.map((review, index) => (
                <div
                  key={review.id}
                  className="animate-fade-up rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition duration-300 hover:border-teal-200 hover:shadow-md"
                  style={{ animationDelay: `${index * 45}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-600 to-emerald-700 text-xs font-bold text-white">
                      {review.authorName.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {review.authorName}
                        </p>
                        <Stars rating={review.rating} size="md" showValue={false} />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  </div>
                  {review.title ? (
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      {review.title}
                    </p>
                  ) : null}
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {review.comment}
                  </p>
                  {review.images.length > 0 ? (
                    <div className="mt-3 flex gap-2">
                      {review.images.map((image) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={image.id}
                          src={image.imageUrl}
                          alt="Review attachment"
                          className="h-16 w-16 rounded-xl border border-slate-200 object-cover transition hover:scale-105"
                          loading="lazy"
                        />
                      ))}
                    </div>
                  ) : null}
                  {user ? (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs text-slate-500 transition hover:text-slate-700">
                        Report review
                      </summary>
                      <ActionForm action={reportReviewAction} className="mt-2">
                        <input type="hidden" name="reviewId" value={review.id} />
                        <textarea
                          name="reason"
                          required
                          rows={2}
                          placeholder="Why should this review be reviewed?"
                          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                        />
                        <SubmitButton
                          variant="secondary"
                          className="text-xs"
                          pendingLabel="Sending..."
                        >
                          Submit report
                        </SubmitButton>
                      </ActionForm>
                    </details>
                  ) : null}
                </div>
              ))}
            </div>
          )}
          {reviewResult.pagination && reviewResult.pagination.totalPages > 1 ? (
            <div className="flex gap-2 text-sm">
              {reviewResult.pagination.hasPreviousPage ? (
                <Link
                  href={`/products/${product.slug}?reviewPage=${reviewResult.pagination.page - 1}`}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-teal-700 transition hover:border-teal-200 hover:bg-teal-50"
                >
                  ← Newer
                </Link>
              ) : null}
              {reviewResult.pagination.hasNextPage ? (
                <Link
                  href={`/products/${product.slug}?reviewPage=${reviewResult.pagination.page + 1}`}
                  className="ml-auto rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-teal-700 transition hover:border-teal-200 hover:bg-teal-50"
                >
                  Older →
                </Link>
              ) : null}
            </div>
          ) : null}
        </aside>
      </section>

      {related.items.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-xl font-bold text-slate-900">You may also like</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {related.items
              .filter((item) => item.id !== product.id)
              .slice(0, 4)
              .map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
          </div>
        </section>
      ) : null}

      {product.reviewCount === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Be the first to review"
            description="Only customers with a delivered order can leave a review."
          />
        </div>
      ) : null}
    </div>
  );
}
