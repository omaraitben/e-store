"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { formatMoney, fromCents } from "@/lib/money";

export default function CartPage() {
  const { items, subtotalCents, setQuantity, remove, clear } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-900">Cart</h1>
        <div className="mt-8">
          <EmptyState
            title="Your cart is empty"
            description="Add products from the catalog."
            action={
              <Link href="/products" className={buttonClass("primary", "md")}>
                Browse products
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Cart</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.productId}
              className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl || "/product-placeholder.svg"}
                alt={item.name}
                className="h-16 w-16 rounded-lg bg-slate-100 object-cover"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/products/${item.slug}`}
                  className="font-semibold text-slate-900 hover:text-teal-700"
                >
                  {item.name}
                </Link>
                <p className="text-sm text-slate-500">{formatMoney(item.price)} each</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity(item.productId, item.quantity - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 hover:bg-slate-50"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(item.productId, item.quantity + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 hover:bg-slate-50"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="w-24 text-right font-semibold text-slate-900">
                {formatMoney(fromCents(subtotalFor(item.price, item.quantity)))}
              </span>
              <button
                type="button"
                onClick={() => remove(item.productId)}
                className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                aria-label="Remove item"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Summary</h2>
          <div className="mt-3 flex justify-between text-sm text-slate-600">
            <span>Subtotal</span>
            <span>{formatMoney(fromCents(subtotalCents))}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Delivery fee is added at checkout and always confirmed on WhatsApp.
          </p>
          <Link href="/checkout" className={`${buttonClass("primary", "lg")} mt-5 w-full`}>
            Checkout <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={clear}
            className="mt-3 w-full text-sm font-medium text-slate-500 hover:text-rose-600"
          >
            Clear cart
          </button>
        </aside>
      </div>
    </div>
  );
}

function subtotalFor(price: string, quantity: number): number {
  const cents = Math.round(Number(price) * 100);
  return cents * quantity;
}
