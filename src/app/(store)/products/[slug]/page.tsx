import Link from "next/link";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";

import { createReviewAction } from "@/app/actions/store";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { Badge, Field, inputClass } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { getProductBySlug, listCategories, listReviews } from "@/lib/store";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || !product.active) notFound();

  const [reviews, categories, user] = await Promise.all([
    listReviews(product.id, true),
    listCategories(),
    getCurrentUser(),
  ]);
  const category = categories.find((c) => c.slug === product.categorySlug);
  const avg =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="text-sm text-slate-500">
        <Link href="/products" className="hover:text-teal-700">Products</Link>
        {category ? (
          <>
            {" / "}
            <Link href={`/products?category=${category.slug}`} className="hover:text-teal-700">
              {category.name}
            </Link>
          </>
        ) : null}
        {" / "}
        <span className="text-slate-800">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl || "/product-placeholder.svg"}
            alt={product.name}
            className="aspect-square w-full object-cover"
          />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">{product.name}</h1>
          {reviews.length > 0 ? (
            <p className="mt-2 flex items-center gap-1 text-sm text-amber-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {avg.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? "" : "s"}
            </p>
          ) : null}

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">
              {formatMoney(product.price)}
            </span>
            {product.compareAtPrice ? (
              <span className="text-lg text-slate-400 line-through">
                {formatMoney(product.compareAtPrice)}
              </span>
            ) : null}
          </div>

          <p className="mt-4 leading-relaxed text-slate-700">{product.description}</p>

          <div className="mt-4">
            {product.stock > 0 ? (
              <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-200">
                {product.stock} in stock
              </Badge>
            ) : (
              <Badge tone="bg-rose-50 text-rose-700 ring-rose-200">Sold out</Badge>
            )}
          </div>

          <div className="mt-6">
            <AddToCartButton product={product} withQuantity />
          </div>
          <p className="mt-3 text-sm text-slate-500">
            Cash on delivery. You will confirm your order on WhatsApp after checkout.
          </p>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="text-xl font-bold text-slate-900">Reviews</h2>
        {reviews.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No approved reviews yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2">
                  <span className="flex gap-0.5 text-amber-500" aria-label={`${r.rating} stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={
                          i < r.rating
                            ? "h-4 w-4 fill-amber-400 text-amber-400"
                            : "h-4 w-4 text-slate-300"
                        }
                      />
                    ))}
                  </span>
                  <span className="font-semibold text-slate-900">{r.title}</span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{r.body}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {r.authorName} · {formatDate(r.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}

        {user ? (
          <form
            action={createReviewAction}
            className="mt-8 max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-5"
          >
            <h3 className="font-semibold text-slate-900">Write a review</h3>
            <input type="hidden" name="productId" value={product.id} />
            <Field label="Rating (1–5)">
              <select name="rating" required className={inputClass} defaultValue="5">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} star{n === 1 ? "" : "s"}</option>
                ))}
              </select>
            </Field>
            <Field label="Title">
              <input name="title" required minLength={2} maxLength={120} className={inputClass} />
            </Field>
            <Field label="Review" hint="Reviews are published after admin approval.">
              <textarea name="body" required minLength={5} rows={4} className={inputClass} />
            </Field>
            <button type="submit" className={buttonClass("primary", "md")}>
              Submit review
            </button>
          </form>
        ) : (
          <p className="mt-6 text-sm text-slate-600">
            <Link href="/login" className="font-semibold text-teal-700 hover:underline">
              Log in
            </Link>{" "}
            to write a review.
          </p>
        )}
      </section>
    </div>
  );
}
