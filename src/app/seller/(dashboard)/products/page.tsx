import type { Metadata } from "next";
import Link from "next/link";

import { requireActiveSeller } from "@/lib/auth/guards";
import { listSellerProducts } from "@/lib/seller";
import { normalizePagination } from "@/lib/http";
import { formatMoney } from "@/lib/money";
import { ProductRowActions } from "@/components/seller/product-row-actions";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "My products" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function SellerProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { seller } = await requireActiveSeller();
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "12",
  });
  const q = single(params.q);
  const status = single(params.status);

  const result = await listSellerProducts(seller.id, {
    page,
    pageSize,
    q: q || undefined,
    status: status || undefined,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        description="Manage your catalog, pricing, stock and visibility."
        action={
          <Link href="/seller/products/new" className={buttonClass("primary", "md")}>
            New product
          </Link>
        }
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/seller/products">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Product name or slug"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-600">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className={inputClass}>
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button type="submit" className={buttonClass("secondary", "md")}>
            Filter
          </button>
        </form>
      </Card>

      {result.items.length === 0 ? (
        <EmptyState
          title="No products found"
          description={
            q || status
              ? "Try a different search or status filter."
              : "Add your first product to start selling."
          }
          action={
            <Link href="/seller/products/new" className={buttonClass("primary", "md")}>
              New product
            </Link>
          }
        />
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="hidden grid-cols-[minmax(0,1fr)_120px_100px_120px] gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
              <span>Product</span>
              <span>Price</span>
              <span>Stock</span>
              <span>Status</span>
            </div>
            <div className="divide-y divide-slate-100">
              {result.items.map((product) => (
                <div
                  key={product.id}
                  className="grid gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_120px_100px_120px] md:items-center"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.imageUrl ?? "/product-placeholder.svg"}
                      alt=""
                      className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/seller/products/${product.id}/edit`}
                        className="block truncate text-sm font-semibold text-slate-900 hover:text-teal-800"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {product.variantCount} variant(s)
                        {product.isFeatured ? " · featured" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-sm">
                    <p className="font-semibold text-slate-900">{formatMoney(product.price)}</p>
                    <p className="text-xs text-slate-500">base {formatMoney(product.basePrice)}</p>
                  </div>
                  <div>
                    <span
                      className={
                        product.stock <= 5
                          ? "text-sm font-semibold text-rose-600"
                          : "text-sm font-semibold text-slate-800"
                      }
                    >
                      {product.stock}
                    </span>
                  </div>
                  <div className="flex flex-col items-start gap-2">
                    <Badge
                      tone={
                        product.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {product.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <ProductRowActions productId={product.id} isActive={product.isActive} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Pagination
            basePath="/seller/products"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
