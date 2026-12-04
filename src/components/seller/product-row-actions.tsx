"use client";

import Link from "next/link";

import {
  softDeleteProductAction,
  toggleProductActiveAction,
} from "@/app/actions/seller";
import { buttonClass } from "@/components/ui/button";

export function ProductRowActions({
  productId,
  isActive,
}: {
  productId: string;
  isActive: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/seller/products/${productId}/edit`}
        className={buttonClass("secondary", "sm")}
      >
        Edit
      </Link>
      <form action={toggleProductActiveAction}>
        <input type="hidden" name="productId" value={productId} />
        <button type="submit" className={buttonClass("ghost", "sm")}>
          {isActive ? "Deactivate" : "Activate"}
        </button>
      </form>
      <form
        action={softDeleteProductAction}
        onSubmit={(event) => {
          if (!window.confirm("Delete this product? It will be hidden from the store.")) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="productId" value={productId} />
        <button type="submit" className={buttonClass("ghost", "sm", "text-rose-600 hover:bg-rose-50")}>
          Delete
        </button>
      </form>
    </div>
  );
}
