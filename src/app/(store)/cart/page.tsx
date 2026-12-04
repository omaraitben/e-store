import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";

import { requireUser } from "@/lib/auth/guards";
import { getCartSummary } from "@/lib/cart";
import { getAppliedCouponCode } from "@/app/actions/cart";
import {
  applyCouponAction,
  removeCartItemAction,
  removeCouponAction,
  updateCartItemAction,
} from "@/app/actions/cart";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { buttonClass } from "@/components/ui/button";
import { Alert, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Cart" };

function describeAttributes(attributes: Record<string, unknown>) {
  const entries = Object.entries(attributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
  if (entries.length === 0) return "Default option";
  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(", ");
}

export default async function CartPage() {
  const user = await requireUser("/cart");
  const [cart, couponCode] = await Promise.all([
    getCartSummary(user.id),
    getAppliedCouponCode(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Your cart"
        description={`${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"} ready for checkout`}
      />

      {cart.lines.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Your cart is empty"
            description="Browse products and add something you like."
            action={
              <Link href="/products" className={buttonClass("primary", "md")}>
                <ShoppingBag className="h-4 w-4" />
                Browse products
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {cart.hasUnavailable ? (
              <Alert tone="warning">
                Some items are unavailable or exceed current stock. Remove or
                update them before checkout.
              </Alert>
            ) : null}

            {cart.lines.map((line, index) => {
              const lineKey = `${line.itemId}-${index}`;
              return (
                <div
                  key={lineKey}
                  className="group flex animate-fade-up flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-900/5 sm:flex-row"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <Link
                    href={`/products/${line.productSlug}`}
                    className="relative shrink-0 overflow-hidden rounded-xl bg-slate-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={line.imageUrl ?? "/product-placeholder.svg"}
                      alt={line.productName}
                      className="h-24 w-24 object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${line.productSlug}`}
                      className="font-semibold text-slate-900 transition hover:text-teal-800"
                    >
                      {line.productName}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {line.storeName} · {describeAttributes(line.attributes)}
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {formatMoney(line.unitPrice)} each
                    </p>
                    {line.availabilityNote ? (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {line.availabilityNote}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-end gap-3">
                      <ActionForm
                        action={updateCartItemAction}
                        className="flex items-end gap-2"
                      >
                        <input type="hidden" name="itemId" value={line.itemId} />
                        <div>
                          <label
                            htmlFor={`quantity-${lineKey}`}
                            className="mb-1 block text-xs font-medium text-slate-600"
                          >
                            Quantity
                          </label>
                          <input
                            id={`quantity-${lineKey}`}
                            name="quantity"
                            type="number"
                            min={1}
                            max={Math.max(1, line.stockQuantity)}
                            defaultValue={line.quantity}
                            className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                          />
                        </div>
                        <SubmitButton variant="secondary" pendingLabel="Updating...">
                          Update
                        </SubmitButton>
                      </ActionForm>

                      <form action={removeCartItemAction}>
                        <input type="hidden" name="itemId" value={line.itemId} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 pb-2 text-xs font-medium text-rose-600 transition hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </form>
                    </div>
                  </div>
                  <div className="text-right text-sm font-bold text-slate-900">
                    {line.isAvailable ? formatMoney(line.lineTotal) : "—"}
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="sticky top-24 h-fit space-y-4 rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-semibold text-slate-900">
                {formatMoney(cart.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-slate-600">
                <Truck className="h-4 w-4 text-slate-400" />
                Delivery
              </span>
              <span className="text-slate-500">Calculated at checkout</span>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                <BadgePercent className="h-4 w-4 text-teal-600" />
                Coupon
              </p>
              {couponCode ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-teal-50 px-3 py-2 text-sm ring-1 ring-inset ring-teal-100">
                  <span className="font-mono font-semibold text-teal-800">
                    {couponCode}
                  </span>
                  <form action={removeCouponAction}>
                    <button
                      type="submit"
                      className="text-xs font-medium text-rose-600 transition hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </form>
                </div>
              ) : (
                <ActionForm action={applyCouponAction}>
                  <div className="flex gap-2">
                    <input
                      name="code"
                      placeholder="Coupon code"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                    />
                    <SubmitButton variant="secondary" pendingLabel="Applying...">
                      Apply
                    </SubmitButton>
                  </div>
                </ActionForm>
              )}
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              {cart.hasUnavailable || cart.itemCount === 0 ? (
                <button
                  type="button"
                  disabled
                  className={buttonClass("primary", "lg", "w-full")}
                >
                  Fix cart to continue
                </button>
              ) : (
                <Link
                  href="/checkout"
                  className={buttonClass("primary", "lg", "group w-full")}
                >
                  Continue to checkout
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
              )}
              <p className="flex items-start gap-1.5 text-xs text-slate-500">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                Prices, discounts and delivery fees are recalculated on the
                server when you place the order.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
