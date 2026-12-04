import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  cartItems,
  carts,
  products,
  productVariants,
  sellers,
} from "@/lib/db/schema";
import { addMoney, multiplyMoney } from "@/lib/money";

export type CartLine = {
  itemId: string;
  productId: string;
  variantId: string | null;
  productName: string;
  productSlug: string;
  sellerId: string;
  storeName: string;
  imageUrl: string | null;
  attributes: Record<string, unknown>;
  sku: string | null;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  stockQuantity: number;
  isAvailable: boolean;
  availabilityNote: string | null;
};

export type CartSummary = {
  cartId: string;
  lines: CartLine[];
  subtotal: string;
  itemCount: number;
  hasUnavailable: boolean;
};

export async function getOrCreateCart(userId: string): Promise<string> {
  const [existing] = await db
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);
  if (existing) return existing.id;

  const [created] = await db
    .insert(carts)
    .values({ userId })
    .onConflictDoUpdate({ target: carts.userId, set: { updatedAt: new Date() } })
    .returning({ id: carts.id });
  return created.id;
}

export async function getCartSummary(userId: string): Promise<CartSummary> {
  const cartId = await getOrCreateCart(userId);

  const rows = await db
    .select({
      itemId: cartItems.id,
      quantity: cartItems.quantity,
      productId: products.id,
      productName: products.name,
      productSlug: products.slug,
      productActive: products.isActive,
      productDeletedAt: products.deletedAt,
      sellerId: sellers.id,
      storeName: sellers.storeName,
      sellerActive: sellers.isActive,
      variantId: productVariants.id,
      variantActive: productVariants.isActive,
      attributes: productVariants.attributes,
      sku: productVariants.sku,
      priceOverride: productVariants.priceOverride,
      stockQuantity: productVariants.stockQuantity,
      basePrice: products.basePrice,
      imageUrl: sql<string | null>`(
        select pi.image_url
        from product_images pi
        where pi.product_id = ${products.id}
        order by pi.is_primary desc, pi.position asc
        limit 1
      )`,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cartId))
    .orderBy(cartItems.createdAt);

  // Defensive merge: if legacy/duplicate rows exist for the same variant,
  // combine them into a single cart line instead of rendering the same
  // product twice (which previously produced duplicate React keys).
  const groupedRows = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const lineKey = `${row.productId}:${row.variantId ?? "no-variant"}`;
    const existing = groupedRows.get(lineKey);
    if (existing) {
      existing.quantity += row.quantity;
    } else {
      groupedRows.set(lineKey, { ...row });
    }
  }
  const uniqueRows = [...groupedRows.values()];

  let subtotal = "0.00";
  let itemCount = 0;
  let hasUnavailable = false;

  const lines: CartLine[] = uniqueRows.map((row) => {
    const unitPrice = row.priceOverride ?? row.basePrice;
    const lineTotal = multiplyMoney(unitPrice, row.quantity);
    const stock = row.stockQuantity ?? 0;
    let availabilityNote: string | null = null;

    if (!row.productActive || row.productDeletedAt) {
      availabilityNote = "This product is no longer available.";
    } else if (!row.sellerActive) {
      availabilityNote = "This seller is currently inactive.";
    } else if (!row.variantId) {
      availabilityNote = "The selected variant no longer exists.";
    } else if (!row.variantActive) {
      availabilityNote = "The selected variant is unavailable.";
    } else if (row.quantity > stock) {
      availabilityNote = `Only ${stock} available.`;
    }

    if (availabilityNote) hasUnavailable = true;
    if (!availabilityNote) {
      subtotal = addMoney(subtotal, lineTotal);
      itemCount += row.quantity;
    }

    return {
      itemId: row.itemId,
      productId: row.productId,
      variantId: row.variantId,
      productName: row.productName,
      productSlug: row.productSlug,
      sellerId: row.sellerId,
      storeName: row.storeName,
      imageUrl: row.imageUrl,
      attributes: (row.attributes ?? {}) as Record<string, unknown>,
      sku: row.sku,
      quantity: row.quantity,
      unitPrice,
      lineTotal,
      stockQuantity: stock,
      isAvailable: !availabilityNote,
      availabilityNote,
    };
  });

  return { cartId, lines, subtotal, itemCount, hasUnavailable };
}

export async function getCartItemCount(userId: string): Promise<number> {
  const [row] = await db
    .select({
      count: sql<string>`coalesce(sum(${cartItems.quantity}), 0)`,
    })
    .from(cartItems)
    .innerJoin(carts, eq(cartItems.cartId, carts.id))
    .where(eq(carts.userId, userId));
  return Number(row?.count ?? 0);
}

export async function clearCart(cartId: string) {
  await db.delete(cartItems).where(eq(cartItems.cartId, cartId));
}
