import { Trash2 } from "lucide-react";

import {
  createCategoryAction,
  deleteCategoryAction,
} from "@/app/actions/admin";
import { buttonClass } from "@/components/ui/button";
import { PageHeader, inputClass } from "@/components/ui/primitives";
import { listCategories, listProducts } from "@/lib/store";

export const metadata = { title: "Admin categories" };

export default async function AdminCategoriesPage() {
  const [categories, products] = await Promise.all([
    listCategories(),
    listProducts(),
  ]);
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.categorySlug, (counts.get(p.categorySlug) ?? 0) + 1);

  return (
    <div>
      <PageHeader title="Categories" description="Stored in the Categories tab of the Google Sheet." />

      <form
        action={createCategoryAction}
        className="mt-6 flex max-w-md gap-2"
      >
        <input
          name="name"
          required
          minLength={2}
          placeholder="New category name"
          className={inputClass}
        />
        <button type="submit" className={buttonClass("primary", "md")}>
          Add
        </button>
      </form>

      <ul className="mt-6 max-w-2xl divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
        {categories.length === 0 ? (
          <li className="p-5 text-sm text-slate-500">No categories yet.</li>
        ) : (
          categories.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <span className="font-medium text-slate-900">{c.name}</span>
              <span className="text-sm text-slate-400">/{c.slug}</span>
              <span className="text-sm text-slate-500">
                {counts.get(c.slug) ?? 0} product{(counts.get(c.slug) ?? 0) === 1 ? "" : "s"}
              </span>
              <form action={deleteCategoryAction} className="ml-auto">
                <input type="hidden" name="id" value={c.id} />
                <button type="submit" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" aria-label={`Delete ${c.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </form>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
