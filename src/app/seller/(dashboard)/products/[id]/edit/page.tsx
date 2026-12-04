import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireActiveSeller } from "@/lib/auth/guards";
import { listCategories } from "@/lib/catalog";
import { getSellerProductDetail } from "@/lib/seller";
import { deleteProductImageAction, adjustInventoryAction } from "@/app/actions/seller";
import { ProductForm } from "@/components/seller/product-form";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Alert,
  Badge,
  Card,
  Field,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Edit product" };

function describeAttributes(attributes: Record<string, unknown>) {
  const entries = Object.entries(attributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(", ");
}

export default async function EditSellerProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { seller } = await requireActiveSeller();
  const { id } = await params;
  const { saved } = await searchParams;

  const [product, categories] = await Promise.all([
    getSellerProductDetail(seller.id, id),
    listCategories(),
  ]);
  if (!product) notFound();

  return (
    <div className="space-y-5">
      <div>
        <Link href="/seller/products" className="text-sm font-medium text-teal-700 hover:text-teal-800">
          ← Back to products
        </Link>
      </div>

      {saved === "1" ? (
        <Alert tone="success">Product saved.</Alert>
      ) : null}

      <PageHeader
        title={product.name}
        description={`Storefront slug: /products/${product.slug}`}
        action={
          <div className="flex gap-2">
            <Link
              href={`/products/${product.slug}`}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View in store
            </Link>
            <Badge
              tone={
                product.isActive
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-slate-100 text-slate-600 ring-slate-200"
              }
            >
              {product.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
        }
      />

      {product.images.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-base font-bold text-slate-900">Current images</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {product.images.map((image) => (
              <div key={image.id} className="w-32 space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.imageUrl}
                  alt=""
                  className="h-24 w-32 rounded-lg border border-slate-200 object-cover"
                />
                <form action={deleteProductImageAction}>
                  <input type="hidden" name="imageId" value={image.id} />
                  <button
                    type="submit"
                    className="w-full rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Remove image
                  </button>
                </form>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <ProductForm
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
        }))}
        initial={{
          name: product.name,
          description: product.description,
          basePrice: product.basePrice,
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          categoryIds: product.categoryIds,
          variants: product.variants,
        }}
        productId={product.id}
        submitLabel="Save changes"
      />

      <Card className="space-y-4 p-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Inventory</h2>
          <p className="text-xs text-slate-500">
            Stock changes are recorded in inventory movements. Existing variant
            stock is adjusted here, not in the product form.
          </p>
        </div>
        <div className="space-y-3">
          {product.variants.map((variant) => (
            <div
              key={variant.id}
              className="rounded-xl border border-slate-200 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{variant.sku}</p>
                  <p className="text-xs text-slate-500">
                    {describeAttributes(variant.attributes) || "No attributes"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      variant.stockQuantity <= 5
                        ? "bg-rose-50 text-rose-700 ring-rose-200"
                        : "bg-slate-100 text-slate-700 ring-slate-200"
                    }
                  >
                    {variant.stockQuantity} in stock
                  </Badge>
                  {!variant.isActive ? (
                    <Badge tone="bg-slate-100 text-slate-500 ring-slate-200">
                      Archived
                    </Badge>
                  ) : null}
                </div>
              </div>

              {variant.isActive ? (
                <ActionForm action={adjustInventoryAction} className="mt-3">
                  <input type="hidden" name="variantId" value={variant.id} />
                  <div className="grid gap-3 sm:grid-cols-[140px_120px_1fr_auto] sm:items-end">
                    <Field label="Operation" htmlFor={`operation-${variant.id}`}>
                      <select
                        id={`operation-${variant.id}`}
                        name="operation"
                        className={inputClass}
                        defaultValue="add"
                      >
                        <option value="add">Add stock</option>
                        <option value="remove">Remove stock</option>
                      </select>
                    </Field>
                    <Field label="Quantity" htmlFor={`quantity-${variant.id}`}>
                      <input
                        id={`quantity-${variant.id}`}
                        name="quantity"
                        type="number"
                        min={1}
                        required
                        defaultValue={1}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Reason" htmlFor={`reason-${variant.id}`}>
                      <input
                        id={`reason-${variant.id}`}
                        name="reason"
                        placeholder="Restock, correction..."
                        className={inputClass}
                      />
                    </Field>
                    <SubmitButton variant="secondary">Update</SubmitButton>
                  </div>
                </ActionForm>
              ) : null}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
