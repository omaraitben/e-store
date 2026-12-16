"use client";

import { useActionState } from "react";
import Link from "next/link";

import { checkoutAction } from "@/app/actions/store";
import { useCart } from "@/components/cart/cart-provider";
import { buttonClass } from "@/components/ui/button";
import { Alert, Field, inputClass } from "@/components/ui/primitives";
import { formatMoney, fromCents } from "@/lib/money";

export function CheckoutForm({
  deliveryFee,
  defaultName,
}: {
  deliveryFee: number;
  defaultName: string;
}) {
  const { items, subtotalCents } = useCart();
  const [state, action, pending] = useActionState(checkoutAction, null);

  const itemsJson = JSON.stringify(
    items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
  );
  const total = fromCents(subtotalCents + Math.round(deliveryFee * 100));

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="font-semibold text-slate-900">Your cart is empty</p>
        <p className="mt-1 text-sm text-slate-500">Add products before checking out.</p>
        <Link href="/products" className={`${buttonClass("primary", "md")} mt-4`}>
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
    >
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Delivery details</h2>
        {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
        <input type="hidden" name="items" value={itemsJson} />
        <Field label="Full name">
          <input
            name="customerName"
            required
            minLength={2}
            defaultValue={defaultName}
            className={inputClass}
            autoComplete="name"
          />
        </Field>
        <Field label="Phone (WhatsApp)">
          <input
            name="phone"
            required
            minLength={6}
            className={inputClass}
            placeholder="+2126……"
            autoComplete="tel"
          />
        </Field>
        <Field label="City">
          <input name="city" required minLength={2} className={inputClass} autoComplete="address-level2" />
        </Field>
        <Field label="Address">
          <textarea
            name="address"
            required
            minLength={5}
            rows={3}
            className={inputClass}
            autoComplete="street-address"
          />
        </Field>
        <Field label="Notes (optional)">
          <textarea name="notes" rows={2} className={inputClass} />
        </Field>
      </div>

      <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Order summary</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          {items.map((i) => (
            <li key={i.productId} className="flex justify-between gap-2">
              <span className="min-w-0 truncate">
                {i.name} × {i.quantity}
              </span>
              <span>{formatMoney(i.price)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatMoney(fromCents(subtotalCents))}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>{formatMoney(deliveryFee)}</span>
          </div>
          <div className="flex justify-between font-bold text-slate-900">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>
        </div>
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass("primary", "lg")} mt-5 w-full`}
        >
          {pending ? "Placing order…" : "Place order"}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          Cash on delivery · confirm on WhatsApp on the next page
        </p>
      </aside>
    </form>
  );
}
