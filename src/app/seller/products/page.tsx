import type { Metadata } from "next";
import Link from "next/link";

import { requireSeller } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/permissions";
import { listSellerProducts } from "@/lib/seller";
import { normalizePagination } from "@/lib/http";
import { formatMoney } from "@/lib/money";
import { toggleSellerProductAction } from "@/app/actions/seller";
import {
  Alert,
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
  const user = await requireSeller();
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "15",
  });
  const q = single(params.q);
  const status = single(params.status);
  const created = single(params.created) === "1";

  const result = await listSellerProducts({
    sellerId: user.seller.id,
    page,
    pageSize,
    q: q || undefined,
    status: status || undefined,
  });

  const canCreate =
    user.seller.isActive && hasPermission(user, PERMISSIONS.productsCreate);
  const canUpdate =
    user.seller.isActive && hasPermission(user, PERMISSIONS.productsUpdate);

  return (
    <div className="space-y-5">
      <PageHeader
        title="My products"
        description="Add products, set variants and stock, and control what is visible in your storefront."
        action={
          canCreate ? (
            <Link href="/seller/products/new" className={buttonClass("primary", "md")}>
              Add product
            </Link>
          ) : null
        }
      />

      {created ? <Alert tone="success">Product created.</Alert> : null}

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/seller/products">
          <div className="min-w-48 flex-1">
            <label
              htmlFor="q"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Search your products"
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor="status"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={status}
              className={inputClass}
            >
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
          title={q || status ? "No matching products" : "No products yet"}
          description={
            canCreate
              ? "Add your first product so customers can find it in the storefront."
              : "Products will appear here once your store is active."
          }
          action={
            canCreate ? (
              <Link
                href="/seller/products/new"
                className={buttonClass("primary", "sm")}
              >
                Add product
              </Link>
            ) : null
          }
        />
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
                        {formatMoney(product.price)} · {product.stock} in stock ·{" "}
                        {product.variantCount} variant
                        {product.variantCount === 1 ? "" : "s"}
                      </p>
                      {product.categoryNames.length > 0 ? (
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          {product.categoryNames.join(", ")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        product.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {product.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {canUpdate ? (
                      <form action={toggleSellerProductAction}>
                        <input
                          type="hidden"
                          name="productId"
                          value={product.id}
                        />
                        <button
                          type="submit"
                          className={buttonClass(
                            product.isActive ? "secondary" : "primary",
                            "sm",
                          )}
                        >
                          {product.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                    ) : null}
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
