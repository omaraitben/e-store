import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/ui/primitives";
import { listCategoriesWithCounts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const categories = await listCategoriesWithCounts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Categories"
        description="Browse products by category"
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/categories/${category.slug}`}
            className="group rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 group-hover:text-teal-800">
                  {category.name}
                </h2>
                {category.description ? (
                  <p className="mt-1 text-sm text-slate-600">{category.description}</p>
                ) : null}
              </div>
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {category.productCount}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
