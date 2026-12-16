import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { deleteProductAction } from "@/app/actions/admin";
import { buttonClass } from "@/components/ui/button";
import { Badge, PageHeader } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/money";
import { listCategories, listProducts } from "@/lib/store";

export const metadata = { title: "Admin products" };

export default async function AdminProductsPage() {
  const [products, categories] = await Promise.all([
    listProducts(),
    listCategories(),
  ]);
  const catName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name ?? slug;

  return (
    <div>
      <PageHeader
        title="Products"
        description="Your store catalog, stored in the Products tab of the Google Sheet."
        action={
          <Link href="/admin/products/new" className={buttonClass("primary", "md")}>
            <Plus className="h-4 w-4" /> New product
          </Link>
        }
      />

      {products.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No products yet.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-100 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.imageUrl || "/product-placeholder.svg"} alt="" className="h-10 w-10 rounded-lg bg-slate-100 object-cover" />
                      <span>
                        <span className="block font-semibold text-slate-900">{p.name}</span>
                        <span className="block text-xs text-slate-400">/{p.slug}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{catName(p.categorySlug)}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{formatMoney(p.price)}</td>
                  <td className="px-4 py-3 text-slate-700">{p.stock}</td>
                  <td className="px-4 py-3">
                    {p.active ? (
                      <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-200">Active</Badge>
                    ) : (
                      <Badge>Hidden</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center justify-end gap-1">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-teal-700 hover:bg-teal-50"
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </Link>
                      <form action={deleteProductAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" /> Delete
                        </button>
                      </form>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
