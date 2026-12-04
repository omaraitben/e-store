"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import {
  cartItems,
  carts,
  coupons,
  products,
  productVariants,
  sellers,
} from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { getOrCreateCart } from "@/lib/cart";
import { actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { formString } from "@/lib/form";
import { firstError } from "@/lib/form";

const COUPON_COOKIE = "estore_coupon";

function variantCondition(variantId: string | null) {
  return variantId
    ? eq(cartItems.variantId, variantId)
    : isNull(cartItems.variantId);
}

const addSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(99),
});

export async function addToCartAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = addSchema.safeParse({
    productId: formString(formData, "productId"),
    variantId: formString(formData, "variantId"),
    quantity: formString(formData, "quantity") || "1",
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const user = await getCurrentUser();
  if (!user) {
    return actionError("Please sign in before adding items to your cart.");
  }

  const [variant] = await db
    .select({
      variantId: productVariants.id,
      stock: productVariants.stockQuantity,
      variantActive: productVariants.isActive,
      productId: products.id,
      productActive: products.isActive,
      productDeletedAt: products.deletedAt,
      productSlug: products.slug,
      sellerActive: sellers.isActive,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(productVariants.id, parsed.data.variantId),
        eq(products.id, parsed.data.productId),
      ),
    )
    .limit(1);

  if (!variant) return actionError("That product variant is not available.");
  if (!variant.productActive || variant.productDeletedAt) {
    return actionError("This product is no longer available.");
  }
  if (!variant.variantActive) return actionError("This variant is unavailable.");
  if (!variant.sellerActive) return actionError("This seller is not accepting orders.");
  if (variant.stock <= 0) return actionError("This variant is out of stock.");

  const cartId = await getOrCreateCart(user.id);

  if (parsed.data.quantity > variant.stock) {
    return actionError(`Only ${variant.stock} item(s) available.`);
  }

  // Atomic upsert. The unique index on (cart_id, product_id, variant_id)
  // guarantees one line per variant, and setWhere prevents the update from
  // exceeding available stock under concurrent requests.
  const [upserted] = await db
    .insert(cartItems)
    .values({
      cartId,
      productId: parsed.data.productId,
      variantId: parsed.data.variantId,
      quantity: parsed.data.quantity,
    })
    .onConflictDoUpdate({
      target: [cartItems.cartId, cartItems.productId, cartItems.variantId],
      set: {
        quantity: sql`${cartItems.quantity} + ${parsed.data.quantity}`,
        updatedAt: new Date(),
      },
      setWhere: sql`${cartItems.quantity} + ${parsed.data.quantity} <= ${variant.stock}`,
    })
    .returning({ quantity: cartItems.quantity });

  if (!upserted) {
    return actionError(`Only ${variant.stock} item(s) available.`);
  }

  revalidatePath("/cart");
  revalidatePath(`/products/${variant.productSlug}`);
  revalidatePath("/", "layout");
  return actionSuccess("Added to your cart.");
}

export async function updateCartItemAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("Please sign in again.");

  const itemId = formString(formData, "itemId");
  const quantity = Number(formString(formData, "quantity"));
  if (!itemId || !Number.isFinite(quantity)) {
    return actionError("Invalid cart item.");
  }

  const [item] = await db
    .select({
      cartId: cartItems.cartId,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
      stock: productVariants.stockQuantity,
    })
    .from(cartItems)
    .innerJoin(carts, eq(cartItems.cartId, carts.id))
    .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(and(eq(cartItems.id, itemId), eq(carts.userId, user.id)))
    .limit(1);

  if (!item) return actionError("Cart item not found.");

  if (quantity <= 0) {
    // Delete every row for this variant, not just the canonical one, so any
    // legacy duplicate rows cannot reappear after removal.
    await db
      .delete(cartItems)
      .where(
        and(
          eq(cartItems.cartId, item.cartId),
          eq(cartItems.productId, item.productId),
          variantCondition(item.variantId),
        ),
      );
    revalidatePath("/cart");
    revalidatePath("/", "layout");
    return actionSuccess("Item removed.");
  }

  const nextQuantity = Math.min(quantity, 99);
  if (item.stock !== null && nextQuantity > item.stock) {
    return actionError(`Only ${item.stock} item(s) available.`);
  }

  // Keep the selected row as the canonical line and collapse any duplicate
  // rows for the same variant into it.
  await db.transaction(async (tx) => {
    await tx
      .update(cartItems)
      .set({ quantity: nextQuantity, updatedAt: new Date() })
      .where(eq(cartItems.id, itemId));

    await tx
      .delete(cartItems)
      .where(
        and(
          eq(cartItems.cartId, item.cartId),
          eq(cartItems.productId, item.productId),
          variantCondition(item.variantId),
          ne(cartItems.id, itemId),
        ),
      );
  });

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return actionSuccess("Cart updated.");
}

export async function removeCartItemAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;

  const itemId = formString(formData, "itemId");
  if (!itemId) return;

  const [item] = await db
    .select({
      cartId: cartItems.cartId,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
    })
    .from(cartItems)
    .innerJoin(carts, eq(cartItems.cartId, carts.id))
    .where(and(eq(cartItems.id, itemId), eq(carts.userId, user.id)))
    .limit(1);
  if (!item) return;

  await db
    .delete(cartItems)
    .where(
      and(
        eq(cartItems.cartId, item.cartId),
        eq(cartItems.productId, item.productId),
        variantCondition(item.variantId),
      ),
    );
  revalidatePath("/cart");
  revalidatePath("/", "layout");
}

export async function applyCouponAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("Please sign in again.");

  const code = formString(formData, "code").trim().toUpperCase();
  if (!code) return actionError("Enter a coupon code.");

  const [coupon] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, code))
    .limit(1);

  const now = new Date();
  if (
    !coupon ||
    !coupon.isActive ||
    coupon.startsAt > now ||
    coupon.expiresAt < now
  ) {
    return actionError("This coupon is not valid.");
  }

  const cookieStore = await cookies();
  cookieStore.set(COUPON_COOKIE, coupon.code, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60,
  });

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return actionSuccess(`Coupon ${coupon.code} applied.`);
}

export async function removeCouponAction() {
  const cookieStore = await cookies();
  cookieStore.delete(COUPON_COOKIE);
  revalidatePath("/cart");
  revalidatePath("/checkout");
}

export async function getAppliedCouponCode(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(COUPON_COOKIE)?.value ?? null;
}
