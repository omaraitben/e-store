"use client";

import { useActionState, useState } from "react";

import { saveProductAction } from "@/app/actions/seller";
import { FormFeedback } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Card,
  Field,
  inputClass,
  labelClass,
} from "@/components/ui/primitives";

type Category = { id: string; name: string };

type InitialVariant = {
  id: string;
  sku: string;
  attributes: Record<string, unknown>;
  priceOverride: string | null;
  stockQuantity: number;
};

export type ProductFormInitial = {
  name: string;
  description: string;
  basePrice: string;
  isActive: boolean;
  isFeatured: boolean;
  categoryIds: string[];
  variants: InitialVariant[];
};

type VariantRow = {
  key: string;
  id?: string;
  sku: string;
  color: string;
  size: string;
  custom: string;
  priceOverride: string;
  stock: string;
};

function customAttributes(attributes: Record<string, unknown>) {
  return Object.entries(attributes)
    .filter(([key]) => !["color", "size"].includes(key))
    .map(([key, value]) => `${key}=${String(value)}`)
    .join(", ");
}

function toRow(variant: InitialVariant, index: number): VariantRow {
  return {
    key: variant.id || `new-${index}`,
    id: variant.id,
    sku: variant.sku,
    color: String(variant.attributes?.color ?? ""),
    size: String(variant.attributes?.size ?? ""),
    custom: customAttributes(variant.attributes ?? {}),
    priceOverride: variant.priceOverride ?? "",
    stock: String(variant.stockQuantity),
  };
}

function emptyRow(): VariantRow {
  return {
    key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sku: "",
    color: "",
    size: "",
    custom: "",
    priceOverride: "",
    stock: "0",
  };
}

function parseCustom(value: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const chunk of value.split(",")) {
    const index = chunk.indexOf("=");
    if (index === -1) continue;
    const key = chunk.slice(0, index).trim();
    const val = chunk.slice(index + 1).trim();
    if (key) result[key] = val;
  }
  return result;
}

function buildAttributes(row: VariantRow) {
  const attributes: Record<string, string> = {};
  if (row.color.trim()) attributes.color = row.color.trim();
  if (row.size.trim()) attributes.size = row.size.trim();
  return { ...attributes, ...parseCustom(row.custom) };
}

export function ProductForm({
  categories,
  initial,
  productId,
  submitLabel,
}: {
  categories: Category[];
  initial?: ProductFormInitial;
  productId?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(saveProductAction, undefined);
  const [rows, setRows] = useState<VariantRow[]>(() =>
    initial?.variants.length
      ? initial.variants.map(toRow)
      : [emptyRow()],
  );

  const payload = rows.map((row) => ({
    ...(row.id ? { id: row.id } : {}),
    sku: row.sku.trim(),
    attributes: buildAttributes(row),
    priceOverride: row.priceOverride.trim() || undefined,
    stockQuantity: Math.max(0, Math.floor(Number(row.stock) || 0)),
  }));

  function updateRow(key: string, patch: Partial<VariantRow>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <FormFeedback state={state} />
      {productId ? <input type="hidden" name="productId" value={productId} /> : null}
      <input type="hidden" name="variantsJson" value={JSON.stringify(payload)} />

      <Card className="space-y-4 p-5">
        <h2 className="text-base font-bold text-slate-900">Product details</h2>
        <Field label="Product name" htmlFor="name">
          <input
            id="name"
            name="name"
            required
            minLength={2}
            maxLength={200}
            defaultValue={initial?.name ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Description" htmlFor="description">
          <textarea
            id="description"
            name="description"
            required
            rows={5}
            maxLength={10000}
            defaultValue={initial?.description ?? ""}
            className={inputClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Base price"
            htmlFor="basePrice"
            hint="Used for variants without a price override."
          >
            <input
              id="basePrice"
              name="basePrice"
              required
              inputMode="decimal"
              defaultValue={initial?.basePrice ?? ""}
              placeholder="199.00"
              className={inputClass}
            />
          </Field>
          <div className="space-y-2 pt-6">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={initial?.isActive ?? true}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              Visible in the storefront
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="isFeatured"
                defaultChecked={initial?.isFeatured ?? false}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              Featured product
            </label>
          </div>
        </div>
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="text-base font-bold text-slate-900">Categories</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <label
              key={category.id}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
            >
              <input
                type="checkbox"
                name="categoryIds"
                value={category.id}
                defaultChecked={initial?.categoryIds.includes(category.id) ?? false}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              {category.name}
            </label>
          ))}
        </div>
      </Card>

      <Card className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Variants</h2>
            <p className="text-xs text-slate-500">
              Every product needs at least one variant. SKUs must be unique.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRows((current) => [...current, emptyRow()])}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Add variant
          </button>
        </div>

        <div className="space-y-3">
          {rows.map((row, index) => (
            <div key={row.key} className="rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Variant {index + 1}
                  {row.id ? " · existing" : ""}
                </span>
                {rows.length > 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setRows((current) => current.filter((item) => item.key !== row.key))
                    }
                    className="text-xs font-medium text-rose-600 hover:text-rose-700"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className={labelClass}>SKU</label>
                  <input
                    value={row.sku}
                    onChange={(event) => updateRow(row.key, { sku: event.target.value })}
                    required
                    className={inputClass}
                    placeholder="TSHIRT-BLK-M"
                  />
                </div>
                <div>
                  <label className={labelClass}>Color</label>
                  <input
                    value={row.color}
                    onChange={(event) => updateRow(row.key, { color: event.target.value })}
                    className={inputClass}
                    placeholder="Black"
                  />
                </div>
                <div>
                  <label className={labelClass}>Size</label>
                  <input
                    value={row.size}
                    onChange={(event) => updateRow(row.key, { size: event.target.value })}
                    className={inputClass}
                    placeholder="M"
                  />
                </div>
                <div>
                  <label className={labelClass}>Price override</label>
                  <input
                    value={row.priceOverride}
                    onChange={(event) =>
                      updateRow(row.key, { priceOverride: event.target.value })
                    }
                    inputMode="decimal"
                    className={inputClass}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className={labelClass}>Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={row.stock}
                    onChange={(event) => updateRow(row.key, { stock: event.target.value })}
                    className={inputClass}
                    disabled={Boolean(row.id)}
                  />
                  {row.id ? (
                    <p className="mt-1 text-xs text-slate-500">
                      Use the inventory section to adjust existing stock.
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className={labelClass}>Custom attributes</label>
                  <input
                    value={row.custom}
                    onChange={(event) => updateRow(row.key, { custom: event.target.value })}
                    className={inputClass}
                    placeholder="material=cotton, fit=slim"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="text-base font-bold text-slate-900">Images</h2>
        <p className="text-xs text-slate-500">
          JPEG, PNG, WEBP or GIF. You can upload several images at once.
        </p>
        <input
          type="file"
          name="images"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
        />
      </Card>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving product...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
