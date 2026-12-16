import { buttonClass } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/primitives";
import type { Category, Product } from "@/lib/types";

export function ProductForm({
  action,
  categories,
  product,
}: {
  action: (formData: FormData) => void;
  categories: Category[];
  product?: Product;
}) {
  return (
    <form action={action} className="max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      <Field label="Name">
        <input name="name" required minLength={2} defaultValue={product?.name ?? ""} className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea name="description" rows={4} defaultValue={product?.description ?? ""} className={inputClass} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price">
          <input name="price" required inputMode="decimal" placeholder="199.00" defaultValue={product?.price ?? ""} className={inputClass} />
        </Field>
        <Field label="Compare-at price (optional, sale)" hint="Leave empty if not on sale.">
          <input name="compareAtPrice" inputMode="decimal" placeholder="249.00" defaultValue={product?.compareAtPrice ?? ""} className={inputClass} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <select name="categorySlug" required defaultValue={product?.categorySlug ?? ""} className={inputClass}>
            <option value="" disabled>Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Stock">
          <input name="stock" type="number" min={0} required defaultValue={product?.stock ?? 0} className={inputClass} />
        </Field>
      </div>

      <Field label="Image URL" hint="Paste an image link (hosted anywhere). The slug is generated from the name on create.">
        <input name="imageUrl" type="url" defaultValue={product?.imageUrl ?? ""} className={inputClass} placeholder="https://…" />
      </Field>

      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          name="active"
          defaultChecked={product ? product.active : true}
          className="h-4 w-4 accent-teal-700"
        />
        Active (visible in the store)
      </label>

      <button type="submit" className={buttonClass("primary", "lg")}>
        {product ? "Save changes" : "Create product"}
      </button>
    </form>
  );
}
