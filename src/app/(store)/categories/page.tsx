import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { listCategories, listProducts } from "@/lib/store";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [categories, products] = await Promise.all([
    listCategories(),
    listProducts({ activeOnly: true }),
  ]);
  const counts = new Map<string, number>();
  for (const p of products) {
    counts.set(p.categorySlug, (counts.get(p.categorySlug) ?? 0) + 1);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
      {categories.length === 0 ? (
        <p className="mt-6 text-slate-500">No categories yet.</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/products?category=${c.slug}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-600"
              >
                <span>
                  <span className="font-semibold text-slate-900">{c.name}</span>
                  <span className="block text-sm text-slate-500">
                    {counts.get(c.slug) ?? 0} product{(counts.get(c.slug) ?? 0) === 1 ? "" : "s"}
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
