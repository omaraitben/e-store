import type { Metadata } from "next";
import Link from "next/link";

import { requireActiveSeller } from "@/lib/auth/guards";
import { listCategories } from "@/lib/catalog";
import { createSellerProductAction } from "@/app/actions/seller";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { VariantFields } from "@/components/seller/variant-fields";
import {
  Alert,
  Card,
  Field,
  PageHeader,
  inputClass,
  labelClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Add product" };

export default async function NewSellerProductPage() {
  await requireActiveSeller("/seller/products/new");
  const categories = await listCategories();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Add product"
        description="Create a product with at least one variant. Customers can only see products from active stores."
        action={
          <Link
            href="/seller/products"
            className={buttonClass("secondary", "md")}
          >
            Cancel
          </Link>
        }
      />

      {categories.length === 0 ? (
        <Alert tone="warning">
          No product categories exist yet. Ask a platform administrator to create
          a category before adding products.
        </Alert>
      ) : (
        <Card className="p-5">
          <ActionForm action={createSellerProductAction}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name" htmlFor="name">
                <input
                  id="name"
                  name="name"
                  required
                  maxLength={200}
                  placeholder="Classic cotton t-shirt"
                  className={inputClass}
                />
              </Field>
              <Field
                label="Base price"
                htmlFor="basePrice"
                hint="Variant prices can override this."
              >
                <input
                  id="basePrice"
                  name="basePrice"
                  required
                  inputMode="decimal"
                  placeholder="129.00"
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Description" htmlFor="description">
              <textarea
                id="description"
                name="description"
                required
                rows={6}
                maxLength={10000}
                placeholder="Describe the product, materials, sizing and anything customers should know."
                className={inputClass}
              />
            </Field>

            <fieldset>
              <legend className={labelClass}>Categories</legend>
              <div className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <label
                    key={category.id}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      name="categoryIds"
                      value={category.id}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500"
                    />
                    {category.name}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Choose at least one category.
              </p>
            </fieldset>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500"
                />
                Publish this product immediately
              </label>
              <p className="mt-1 text-xs text-slate-500">
                Featured products are selected by the marketplace team.
              </p>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-slate-900">Variants</h2>
              <p className="mb-3 mt-1 text-xs text-slate-500">
                Every product needs at least one variant. Use options such as
                <span className="font-mono"> color=Black, size=M</span>.
              </p>
              <VariantFields />
            </div>

            <Field
              label="Product photos"
              htmlFor="images"
              hint="Optional, up to 5 images. JPEG, PNG, WEBP or GIF, max 5MB each."
            >
              <input
                id="images"
                type="file"
                name="images"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
              />
            </Field>

            <div className="flex flex-wrap gap-2">
              <SubmitButton pendingLabel="Creating product...">
                Create product
              </SubmitButton>
              <Link
                href="/seller/products"
                className={buttonClass("secondary", "md")}
              >
                Cancel
              </Link>
            </div>
          </ActionForm>
        </Card>
      )}
    </div>
  );
}
