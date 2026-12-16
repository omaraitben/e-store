import Link from "next/link";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock <= 0;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-slate-100"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.imageUrl || "/product-placeholder.svg"}
          alt={product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {product.compareAtPrice ? (
          <span className="absolute left-3 top-3 rounded-full bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white">
            Sale
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white">
            Sold out
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-slate-900">
            {formatMoney(product.price)}
          </span>
          {product.compareAtPrice ? (
            <span className="text-sm text-slate-400 line-through">
              {formatMoney(product.compareAtPrice)}
            </span>
          ) : null}
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          {product.stock > 0 ? (
            <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-200">
              {product.stock} in stock
            </Badge>
          ) : (
            <Badge tone="bg-rose-50 text-rose-700 ring-rose-200">
              Unavailable
            </Badge>
          )}
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  );
}
