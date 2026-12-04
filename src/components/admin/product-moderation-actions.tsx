"use client";

import {
  deleteAdminProductAction,
  toggleAdminProductAction,
} from "@/app/actions/admin";
import { buttonClass } from "@/components/ui/button";

export function AdminProductActions({
  productId,
  isActive,
}: {
  productId: string;
  isActive: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <form action={toggleAdminProductAction}>
        <input type="hidden" name="productId" value={productId} />
        <button type="submit" className={buttonClass("secondary", "sm")}>
          {isActive ? "Deactivate" : "Activate"}
        </button>
      </form>
      <form
        action={deleteAdminProductAction}
        onSubmit={(event) => {
          if (!window.confirm("Soft-delete this product from the marketplace?")) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="productId" value={productId} />
        <button
          type="submit"
          className={buttonClass("ghost", "sm", "text-rose-600 hover:bg-rose-50")}
        >
          Delete
        </button>
      </form>
    </div>
  );
}
