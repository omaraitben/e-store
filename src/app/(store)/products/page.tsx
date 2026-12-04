import type { Metadata } from "next";
import Link from "next/link";

import { ProductCard } from "@/components/products/product-card";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/primitives";
import { Pagination } from "@/components/ui/pagination";
import {
  listCategories,
  listProducts,
  type CatalogSort,
} from "@/lib/catalog";
import { normalizePagination } from "@/lib/http";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Products" };

type SearchParams = Record<string, string | string[] | undefined>;

const SORTS: { value: CatalogSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "popular", label: "Most popular" },
  { value: "name", label: "Name A–Z" },
];

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const paginationInput = normalizePagination({
    page: single(params.page),
    pageSize: single(params.pageSize) || "12",
  });
  const q = single(params.q).trim();
  const category = single(params.category);
  const sortRaw = single(params.sort);
  const sort: CatalogSort = (["newest", "price_asc", "price_desc", "popular", "name"] as const).includes(
    sortRaw as CatalogSort,
  )
    ? (sortRaw as CatalogSort)
    : "newest";

  const filters = {
    q: q || undefined,
    category: category || undefined,
    minPrice: single(params.minPrice) || undefined,
    maxPrice: single(params.maxPrice) || undefined,
    inStock: single(params.inStock) === "on",
    featured: single(params.featured) === "on",
    discounted: single(params.discounted) === "on",
    sort,
    page: paginationInput.page,
    pageSize: paginationInput.pageSize,
  };

  const [result, categories] = await Promise.all([
    listProducts(filters),
    listCategories(),
  ]);

  const hasFilters = Boolean(
    q || category || filters.minPrice || filters.maxPrice || filters.inStock || filters.featured || filters.discounted,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Products"
        description={
          result.pagination.totalItems > 0
            ? `${result.pagination.totalItems} products available`
            : "Browse the marketplace"
        }
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside>
          <form className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <label htmlFor="q" className="mb-1.5 block text-sm font-medium text-slate-700">
                Search
              </label>
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Name, description, store"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div>
              <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="category"
                name="category"
                defaultValue={category}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="minPrice" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Min price
                </label>
                <input
                  id="minPrice"
                  name="minPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={single(params.minPrice)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>
              <div>
                <label htmlFor="maxPrice" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Max price
                </label>
                <input
                  id="maxPrice"
                  name="maxPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={single(params.maxPrice)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium text-slate-700">Availability</legend>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="inStock" defaultChecked={filters.inStock} className="h-4 w-4 rounded border-slate-300 text-teal-700" />
                In stock only
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="featured" defaultChecked={filters.featured} className="h-4 w-4 rounded border-slate-300 text-teal-700" />
                Featured only
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="discounted" defaultChecked={filters.discounted} className="h-4 w-4 rounded border-slate-300 text-teal-700" />
                Discounted only
              </label>
            </fieldset>

            <div>
              <label htmlFor="sort" className="mb-1.5 block text-sm font-medium text-slate-700">
                Sort by
              </label>
              <select
                id="sort"
                name="sort"
                defaultValue={sort}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button type="submit" className={buttonClass("primary", "md", "flex-1")}>
                Apply
              </button>
              <Link href="/products" className={cn(buttonClass("secondary", "md"), "flex-1")}>
                Reset
              </Link>
            </div>
          </form>
        </aside>

        <div>
          {hasFilters ? (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Active filters:</span>
              {q ? <span className="rounded-full bg-slate-200 px-2 py-1">Search: {q}</span> : null}
              {category ? <span className="rounded-full bg-slate-200 px-2 py-1">Category: {category}</span> : null}
              {filters.minPrice ? <span className="rounded-full bg-slate-200 px-2 py-1">Min: {filters.minPrice}</span> : null}
              {filters.maxPrice ? <span className="rounded-full bg-slate-200 px-2 py-1">Max: {filters.maxPrice}</span> : null}
              {filters.inStock ? <span className="rounded-full bg-slate-200 px-2 py-1">In stock</span> : null}
              {filters.featured ? <span className="rounded-full bg-slate-200 px-2 py-1">Featured</span> : null}
              {filters.discounted ? <span className="rounded-full bg-slate-200 px-2 py-1">Discounted</span> : null}
            </div>
          ) : null}

          {result.items.length === 0 ? (
            <EmptyState
              title="No products found"
              description="Try adjusting your search or filters."
              action={
                <Link href="/products" className={buttonClass("secondary", "md")}>
                  Clear filters
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <div className="mt-8">
                <Pagination
                  basePath="/products"
                  searchParams={params}
                  pagination={result.pagination}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
