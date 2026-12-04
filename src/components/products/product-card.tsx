import Link from "next/link";
import { Star, StarHalf } from "lucide-react";

import type { ProductListItem } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/primitives";

const starSizes = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
} as const;

export function Stars({
  rating,
  size = "sm",
  showValue = true,
}: {
  rating: number | string;
  size?: keyof typeof starSizes;
  showValue?: boolean;
}) {
  const parsed = Number(rating);
  const value = Number.isFinite(parsed) ? parsed : 0;
  const rounded = Math.round(value * 2) / 2;
  return (
    <span
      role="img"
      className="inline-flex items-center gap-1.5 text-xs text-amber-600"
      aria-label={`Rated ${value.toFixed(1)} out of 5`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) =>
          rounded >= star ? (
            <Star
              key={star}
              className={`${starSizes[size]} fill-amber-400 text-amber-400 drop-shadow-[0_1px_1px_rgba(245,158,11,0.25)]`}
            />
          ) : rounded >= star - 0.5 ? (
            <StarHalf
              key={star}
              className={`${starSizes[size]} fill-amber-400 text-amber-400`}
            />
          ) : (
            <Star key={star} className={`${starSizes[size]} text-slate-300`} />
          ),
        )}
      </span>
      {showValue ? (
        <span className="text-slate-500">
          {value > 0 ? value.toFixed(1) : "New"}
        </span>
      ) : null}
    </span>
  );
}

export function ProductCard({ product }: { product: ProductListItem }) {
  const soldOut = product.stock <= 0;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-slate-100"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.imageUrl ?? "/product-placeholder.svg"}
          alt={product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {product.isFeatured ? (
          <span className="absolute left-3 top-3 rounded-full bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white">
            Featured
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white">
            Sold out
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {product.storeName}
        </p>
        <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <Stars rating={product.rating} />
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-base font-bold text-slate-900">
            {formatMoney(product.price)}
          </span>
          {product.stock > 0 ? (
            <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-200">
              In stock
            </Badge>
          ) : (
            <Badge tone="bg-rose-50 text-rose-700 ring-rose-200">
              Unavailable
            </Badge>
          )}
        </div>
      </div>
    </article>
  );
}
