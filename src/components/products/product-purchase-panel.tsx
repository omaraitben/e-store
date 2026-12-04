"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { addToCartAction } from "@/app/actions/cart";
import { FormFeedback } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/cn";

type VariantOption = {
  id: string;
  sku: string;
  attributes: Record<string, unknown>;
  effectivePrice: string;
  stockQuantity: number;
  isActive: boolean;
};

function describeAttributes(attributes: Record<string, unknown>) {
  const entries = Object.entries(attributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
  if (entries.length === 0) return "Default";
  return entries
    .map(([key, value]) => `${key[0].toUpperCase()}${key.slice(1)}: ${String(value)}`)
    .join(" · ");
}

export function ProductPurchasePanel({
  productId,
  basePrice,
  variants,
  isAuthenticated,
  loginNext,
}: {
  productId: string;
  basePrice: string;
  variants: VariantOption[];
  isAuthenticated: boolean;
  loginNext: string;
}) {
  const activeVariants = variants.filter((variant) => variant.isActive);
  const initial =
    activeVariants.find((variant) => variant.stockQuantity > 0) ??
    activeVariants[0] ??
    variants[0];
  const [selectedId, setSelectedId] = useState(initial?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [state, formAction] = useActionState(addToCartAction, undefined);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const selected = variants.find((variant) => variant.id === selectedId);
  const price = selected?.effectivePrice ?? basePrice;
  const stock = selected?.stockQuantity ?? 0;
  const maxQuantity = Math.max(1, Math.min(stock, 99));

  return (
    <div className="space-y-5">
      <div>
        <p className="text-3xl font-black text-slate-900">{formatMoney(price)}</p>
        <p className="mt-1 text-sm text-slate-600">
          {stock > 0 ? `${stock} in stock` : "Out of stock"}
        </p>
      </div>

      {variants.length > 0 ? (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">
            Choose an option
          </legend>
          <div className="grid gap-2">
            {variants.map((variant) => {
              const disabled = !variant.isActive || variant.stockQuantity <= 0;
              return (
                <label
                  key={variant.id}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm",
                    selectedId === variant.id
                      ? "border-teal-600 bg-teal-50"
                      : "border-slate-300 bg-white hover:border-slate-400",
                    disabled && "cursor-not-allowed opacity-60",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="variantChoice"
                      value={variant.id}
                      checked={selectedId === variant.id}
                      onChange={() => {
                        setSelectedId(variant.id);
                        setQuantity(1);
                      }}
                      disabled={disabled}
                      className="h-4 w-4 text-teal-700"
                    />
                    <span>
                      <span className="font-medium text-slate-800">
                        {describeAttributes(variant.attributes)}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {variant.stockQuantity > 0
                          ? `${variant.stockQuantity} left`
                          : "Sold out"}
                      </span>
                    </span>
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatMoney(variant.effectivePrice)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {isAuthenticated ? (
        <form action={formAction} className="space-y-4">
          <FormFeedback state={state} />
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="variantId" value={selectedId} />
          <div className="flex items-end gap-3">
            <div>
              <label htmlFor="quantity" className="mb-1.5 block text-sm font-medium text-slate-700">
                Quantity
              </label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min={1}
                max={maxQuantity}
                value={quantity}
                onChange={(event) =>
                  setQuantity(
                    Math.max(1, Math.min(maxQuantity, Number(event.target.value) || 1)),
                  )
                }
                className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <SubmitButton
              pendingLabel="Adding..."
              className="flex-1"
            >
              Add to cart
            </SubmitButton>
          </div>
          <p className="text-xs text-slate-500">
            You can review quantities and remove unavailable items in your cart.
          </p>
          {state?.ok ? (
            <Link href="/cart" className="block text-sm font-semibold text-teal-700 hover:text-teal-800">
              Go to cart →
            </Link>
          ) : null}
        </form>
      ) : (
        <Link
          href={`/login?next=${encodeURIComponent(loginNext)}`}
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Sign in to add to cart
        </Link>
      )}
    </div>
  );
}
