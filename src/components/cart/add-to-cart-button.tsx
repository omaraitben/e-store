"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { buttonClass } from "@/components/ui/button";
import type { Product } from "@/lib/types";

export function AddToCartButton({
  product,
  withQuantity = false,
}: {
  product: Product;
  withQuantity?: boolean;
}) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const soldOut = product.stock <= 0;

  return (
    <div className="flex items-center gap-2">
      {withQuantity ? (
        <input
          type="number"
          min={1}
          max={product.stock}
          value={quantity}
          onChange={(e) =>
            setQuantity(Math.max(1, Number(e.target.value) || 1))
          }
          className="h-11 w-20 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          aria-label="Quantity"
        />
      ) : null}
      <button
        type="button"
        disabled={soldOut}
        className={buttonClass(added ? "subtle" : "primary", "lg")}
        onClick={() => {
          add(
            {
              productId: product.id,
              slug: product.slug,
              name: product.name,
              price: product.price,
              imageUrl: product.imageUrl,
            },
            quantity,
          );
          setAdded(true);
          setTimeout(() => setAdded(false), 1500);
        }}
      >
        {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
        {soldOut ? "Sold out" : added ? "Added" : "Add to cart"}
      </button>
    </div>
  );
}
