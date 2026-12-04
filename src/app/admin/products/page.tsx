import type { Metadata } from "next";
import Link from "next/link";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { listAdminProducts } from "@/lib/admin";
import { normalizePagination } from "@/lib/http";
import { formatMoney } from "@/lib/money";
import { AdminProductActions } from "@/components/admin/product-moderation-actions";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Products" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.productsModerate);
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "15",
  });
  const q = single(params.q);
  const status = single(params.status);

  const result = await listAdminProducts({
    page,
    pageSize,
    q: q || undefined,
    status: status || undefined,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        description="Moderate product visibility across the marketplace."
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/admin/products">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Product or store"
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
        <EmptyState title="No products found" />
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100">
              {result.items.map((product) => (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.imageUrl ?? "/product-placeholder.svg"}
                      alt=""
                      className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/products/${product.slug}`}
                        className="block truncate text-sm font-semibold text-slate-900 hover:text-teal-800"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {product.sellerName} · {product.stock} in stock ·{" "}
                        {formatMoney(product.price)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge
                      tone={
                        product.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {product.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <AdminProductActions productId={product.id} isActive={product.isActive} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Pagination
            basePath="/admin/products"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
