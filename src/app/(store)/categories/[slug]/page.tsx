import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/products/product-card";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/primitives";
import { Pagination } from "@/components/ui/pagination";
import { getCategoryBySlug, listProducts } from "@/lib/catalog";
import { normalizePagination } from "@/lib/http";

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  return { title: category?.name ?? "Category" };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const paginationInput = normalizePagination({
    page: single(query.page),
    pageSize: "12",
  });
  const sortValue = single(query.sort);
  const sort = ["newest", "price_asc", "price_desc", "popular", "name"].includes(sortValue)
    ? (sortValue as "newest" | "price_asc" | "price_desc" | "popular" | "name")
    : "newest";

  const result = await listProducts({
    category: slug,
    sort,
    page: paginationInput.page,
    pageSize: paginationInput.pageSize,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-2">
        <Link href="/categories" className="text-sm font-medium text-teal-700 hover:text-teal-800">
          ← All categories
        </Link>
      </div>
      <PageHeader
        title={category.name}
        description={category.description ?? undefined}
        action={
          <form className="flex items-center gap-2">
            <label htmlFor="sort" className="text-sm text-slate-600">
              Sort
            </label>
            <select
              id="sort"
              name="sort"
              defaultValue={sort}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="popular">Most popular</option>
              <option value="name">Name A–Z</option>
            </select>
            <button type="submit" className={buttonClass("secondary", "sm")}>
              Apply
            </button>
          </form>
        }
      />

      {result.items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No products in this category"
            description="Check back soon or browse another category."
            action={
              <Link href="/products" className={buttonClass("secondary", "md")}>
                Browse all products
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {result.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <div className="mt-8">
            <Pagination
              basePath={`/categories/${slug}`}
              searchParams={query}
              pagination={result.pagination}
            />
          </div>
        </>
      )}
    </div>
  );
}
