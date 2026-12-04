"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  categories,
  inventoryMovements,
  productCategories,
  productImages,
  productVariants,
  products,
} from "@/lib/db/schema";
import { getCurrentUser, hasPermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/permissions";
import { ApiError, actionError, type ActionResult } from "@/lib/http";
import {
  firstError,
  formBool,
  formString,
  formStrings,
} from "@/lib/form";
import { productSchema } from "@/lib/validation";
import { uniqueSlug } from "@/lib/slug";
import { recordAudit } from "@/lib/audit";
import { saveUploadedImage } from "@/lib/upload";
import { logger } from "@/lib/logger";

function parseVariantAttributes(raw: string): Record<string, string> {
  const value = raw.trim();
  if (!value) return {};

  if (value.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return Object.fromEntries(
          Object.entries(parsed as Record<string, unknown>)
            .filter(([, entry]) => entry !== null && entry !== undefined)
            .map(([key, entry]) => [key, String(entry)]),
        );
      }
    } catch {
      // Fall through to the key=value parser.
    }
  }

  const attributes: Record<string, string> = {};
  for (const part of value.split(",")) {
    const separator = part.search(/[:=]/);
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim().slice(0, 40);
    const entry = part.slice(separator + 1).trim().slice(0, 80);
    if (key && entry) attributes[key] = entry;
  }
  return attributes;
}

function readVariantInputs(formData: FormData) {
  const skus = formStrings(formData, "variantSku");
  const attributes = formStrings(formData, "variantAttributes");
  const prices = formStrings(formData, "variantPrice");
  const stocks = formStrings(formData, "variantStock");

  return skus.map((sku, index) => ({
    sku: sku.trim(),
    attributes: parseVariantAttributes(attributes[index] ?? ""),
    priceOverride: (prices[index] ?? "").trim(),
    stockQuantity: (stocks[index] ?? "").trim(),
  }));
}

async function activeSellerWith(permission: (typeof PERMISSIONS)[keyof typeof PERMISSIONS]) {
  const user = await getCurrentUser();
  if (
    !user ||
    !user.seller ||
    !user.seller.isActive ||
    !hasPermission(user, permission)
  ) {
    return null;
  }
  return user;
}

export async function createSellerProductAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await activeSellerWith(PERMISSIONS.productsCreate);
  if (!user?.seller) {
    return actionError(
      "Only active sellers with product permissions can add products.",
    );
  }

  const parsed = productSchema.safeParse({
    name: formString(formData, "name"),
    description: formString(formData, "description"),
    basePrice: formString(formData, "basePrice"),
    categoryIds: formStrings(formData, "categoryIds"),
    isActive: formBool(formData, "isActive"),
    variants: readVariantInputs(formData),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const categoryIds = [...new Set(parsed.data.categoryIds)];
  const categoryRows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(inArray(categories.id, categoryIds));
  if (categoryRows.length !== categoryIds.length) {
    return actionError("Choose valid categories.");
  }

  const seenSkus = new Set<string>();
  for (const variant of parsed.data.variants) {
    if (seenSkus.has(variant.sku)) {
      return actionError(`SKU ${variant.sku} is used more than once.`);
    }
    seenSkus.add(variant.sku);
  }

  const existingSkus = await db
    .select({ sku: productVariants.sku })
    .from(productVariants)
    .where(inArray(productVariants.sku, [...seenSkus]));
  if (existingSkus.length > 0) {
    return actionError(`SKU ${existingSkus[0].sku} is already in use.`);
  }

  const slug = uniqueSlug(parsed.data.name);
  const sellerId = user.seller.id;
  const userId = user.id;

  try {
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({
          sellerId,
          name: parsed.data.name,
          slug,
          description: parsed.data.description,
          basePrice: parsed.data.basePrice,
          isActive: parsed.data.isActive ?? true,
          isFeatured: false,
        })
        .returning({ id: products.id });

      await tx.insert(productCategories).values(
        categoryIds.map((categoryId) => ({
          productId: created.id,
          categoryId,
        })),
      );

      const createdVariants = await tx
        .insert(productVariants)
        .values(
          parsed.data.variants.map((variant) => ({
            productId: created.id,
            sku: variant.sku,
            attributes: variant.attributes,
            priceOverride: variant.priceOverride || null,
            stockQuantity: variant.stockQuantity,
            isActive: true,
          })),
        )
        .returning({
          id: productVariants.id,
          stockQuantity: productVariants.stockQuantity,
        });

      const movements = createdVariants
        .filter((variant) => variant.stockQuantity > 0)
        .map((variant) => ({
          variantId: variant.id,
          sellerId,
          movementType: "initial",
          quantity: variant.stockQuantity,
          previousStock: 0,
          newStock: variant.stockQuantity,
          reason: "Initial product stock",
          performedBy: userId,
        }));
      if (movements.length > 0) {
        await tx.insert(inventoryMovements).values(movements);
      }

      const files = formData
        .getAll("images")
        .filter((value): value is File => value instanceof File && value.size > 0)
        .slice(0, 5);

      for (const [index, file] of files.entries()) {
        const imageUrl = await saveUploadedImage(file);
        await tx.insert(productImages).values({
          productId: created.id,
          imageUrl,
          position: index,
          isPrimary: index === 0,
        });
      }
    });
  } catch (error) {
    if (error instanceof ApiError) return actionError(error.message);
    logger.error("seller_product_create_failed", {
      sellerId: user.seller.id,
      message: error instanceof Error ? error.message : String(error),
    });
    return actionError(
      "Could not save this product. Check the SKU and try again.",
    );
  }

  await recordAudit({
    userId: user.id,
    action: "seller_product_created",
    entityType: "product",
    newValues: { name: parsed.data.name, slug, sellerId: user.seller.id },
  });

  revalidatePath("/seller/products");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/categories");
  revalidatePath(`/products/${slug}`);
  redirect("/seller/products?created=1");
}

export async function toggleSellerProductAction(formData: FormData) {
  const user = await activeSellerWith(PERMISSIONS.productsUpdate);
  if (!user?.seller) return;

  const productId = formString(formData, "productId");
  if (!productId) return;

  const [product] = await db
    .select({
      id: products.id,
      slug: products.slug,
      isActive: products.isActive,
    })
    .from(products)
    .where(
      and(
        eq(products.id, productId),
        eq(products.sellerId, user.seller.id),
        isNull(products.deletedAt),
      ),
    )
    .limit(1);
  if (!product) return;

  await db
    .update(products)
    .set({ isActive: !product.isActive, updatedAt: new Date() })
    .where(
      and(
        eq(products.id, product.id),
        eq(products.sellerId, user.seller.id),
      ),
    );

  await recordAudit({
    userId: user.id,
    action: product.isActive
      ? "seller_product_deactivated"
      : "seller_product_activated",
    entityType: "product",
    entityId: product.id,
    oldValues: { isActive: product.isActive },
    newValues: { isActive: !product.isActive },
  });

  revalidatePath("/seller/products");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath(`/products/${product.slug}`);
}
