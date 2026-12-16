"use client";

import { useEffect } from "react";

import { useCart } from "@/components/cart/cart-provider";

/** Clears the local cart after a successful checkout redirect. */
export function ClearCartEffect() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
