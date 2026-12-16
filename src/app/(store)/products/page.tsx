import Link from "next/link";

import { ProductCard } from "@/components/products/product-card";
import { EmptyState } from "@/components/ui/primitives";
import { listCategories, listProducts } from "@/lib/store";
import { cn } from "@/lib/cn";

export const metadata = { title: "Products" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const [products, categories] = await Promise.all([
    listProducts({
      activeOnly: true,
      categorySlug: params.category || undefined,
      query: params.q || undefined,
    }),
    listCategories(),
  ]);

  const sorted = [...products];
  if (params.sort === "price-asc") sorted.sort((a, b) => Number(a.price) - Number(b.price));
  if (params.sort === "price-desc") sorted.sort((a, b) => Number(b.price) - Number(a.price));
  if (params.sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));

  const chip = (active: boolean) =>
    cn(
      "rounded-full px-4 py-2 text-sm font-medium ring-1 ring-inset transition",
      active
        ? "bg-teal-700 text-white ring-teal-700"
        : "bg-white text-slate-700 ring-slate-300 hover:ring-teal-600",
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Products</h1>

      <form method="get" className="mt-6 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Search products…"
          className="h-10 w-64 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
        />
        {params.category ? (
          <input type="hidden" name="category" value={params.category} />
        ) : null}
        <select
          name="sort"
          defaultValue={params.sort ?? ""}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
        >
          <option value="">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="name">Name</option>
        </select>
        <button
          type="submit"
          className="h-10 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Search
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/products" className={chip(!params.category)}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/products?category=${c.slug}`}
            className={chip(params.category === c.slug)}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No products found"
            description="Try a different search or category."
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {sorted.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
