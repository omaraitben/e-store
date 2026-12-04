"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  categories,
  inventoryMovements,
  notifications,
  productCategories,
  productImages,
  products,
  productVariants,
  roles,
  sellers,
  userRoles,
} from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { ApiError, actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { firstError, formBool, formString, formStrings } from "@/lib/form";
import {
  inventoryAdjustmentSchema,
  productSchema,
  sellerOnboardingSchema,
  storeSettingsSchema,
} from "@/lib/validation";
import { saveUploadedImage } from "@/lib/upload";
import { uniqueSlug } from "@/lib/slug";
import { recordAudit } from "@/lib/audit";
import { isValidWhatsAppNumber, normalizeWhatsAppNumber } from "@/lib/whatsapp";
import {
  SELLER_APPLICATIONS_ENABLED,
  SELLER_PORTAL_ENABLED,
} from "@/lib/features";

const SELLER_PORTAL_DISABLED_MESSAGE =
  "Seller tools are temporarily unavailable.";

export async function createSellerApplicationAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  if (!SELLER_APPLICATIONS_ENABLED) {
    return actionError("Seller applications are currently closed.");
  }
  const user = await getCurrentUser();
  if (!user) return actionError("Please sign in again.");
  if (user.seller) redirect("/seller");

  const parsed = sellerOnboardingSchema.safeParse({
    storeName: formString(formData, "storeName"),
    storeDescription: formString(formData, "storeDescription"),
    whatsappNumber: formString(formData, "whatsappNumber"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));
  if (!isValidWhatsAppNumber(parsed.data.whatsappNumber)) {
    return actionError("Enter a valid WhatsApp number in international format.");
  }

  const [existingName] = await db
    .select({ id: sellers.id })
    .from(sellers)
    .where(eq(sellers.storeName, parsed.data.storeName))
    .limit(1);
  if (existingName) return actionError("That store name is already taken.");

  let sellerId: string;
  try {
    sellerId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(sellers)
        .values({
          userId: user.id,
          storeName: parsed.data.storeName,
          storeDescription: parsed.data.storeDescription || null,
          whatsappNumber: normalizeWhatsAppNumber(parsed.data.whatsappNumber),
          isActive: false,
        })
        .returning({ id: sellers.id });

      const [sellerRole] = await tx
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.name, "seller"))
        .limit(1);
      if (sellerRole) {
        await tx
          .insert(userRoles)
          .values({ userId: user.id, roleId: sellerRole.id })
          .onConflictDoNothing();
      }

      const adminRole = await tx
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.name, "admin"))
        .limit(1);
      if (adminRole[0]) {
        const admins = await tx
          .select({ userId: userRoles.userId })
          .from(userRoles)
          .where(eq(userRoles.roleId, adminRole[0].id));
        for (const admin of admins) {
          await tx.insert(notifications).values({
            userId: admin.userId,
            title: "New seller application",
            message: `${parsed.data.storeName} applied to sell on the platform.`,
            notificationType: "system",
            relatedEntityType: "seller",
            relatedEntityId: created.id,
          });
        }
      }

      return created.id;
    });
  } catch {
    return actionError("Could not submit your seller application.");
  }

  await recordAudit({
    userId: user.id,
    action: "seller_application_submitted",
    entityType: "seller",
    entityId: sellerId,
    newValues: { storeName: parsed.data.storeName },
  });

  redirect("/seller?applied=1");
}

export async function updateStoreSettingsAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  if (!SELLER_PORTAL_ENABLED) return actionError(SELLER_PORTAL_DISABLED_MESSAGE);
  const user = await getCurrentUser();
  if (!user?.seller) return actionError("Seller account required.");

  const parsed = storeSettingsSchema.safeParse({
    storeName: formString(formData, "storeName"),
    storeDescription: formString(formData, "storeDescription"),
    whatsappNumber: formString(formData, "whatsappNumber"),
    whatsappEnabled: formBool(formData, "whatsappEnabled"),
    logoUrl: formString(formData, "logoUrl"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));
  if (!isValidWhatsAppNumber(parsed.data.whatsappNumber)) {
    return actionError("Enter a valid WhatsApp number in international format.");
  }

  const [duplicate] = await db
    .select({ id: sellers.id })
    .from(sellers)
    .where(eq(sellers.storeName, parsed.data.storeName))
    .limit(1);
  if (duplicate && duplicate.id !== user.seller.id) {
    return actionError("That store name is already taken.");
  }

  await db
    .update(sellers)
    .set({
      storeName: parsed.data.storeName,
      storeDescription: parsed.data.storeDescription || null,
      whatsappNumber: normalizeWhatsAppNumber(parsed.data.whatsappNumber),
      whatsappEnabled: parsed.data.whatsappEnabled ?? false,
      logoUrl: parsed.data.logoUrl || null,
      updatedAt: new Date(),
    })
    .where(eq(sellers.id, user.seller.id));

  await recordAudit({
    userId: user.id,
    action: "seller_settings_updated",
    entityType: "seller",
    entityId: user.seller.id,
    newValues: {
      storeName: parsed.data.storeName,
      whatsappEnabled: parsed.data.whatsappEnabled ?? false,
    },
  });

  revalidatePath("/seller/settings");
  revalidatePath("/seller");
  return actionSuccess("Store settings saved.");
}

type VariantPayload = {
  id?: string;
  sku: string;
  attributes: Record<string, string>;
  priceOverride?: string;
  stockQuantity: number;
};

function parseVariants(raw: string): VariantPayload[] | null {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveProductAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  if (!SELLER_PORTAL_ENABLED) return actionError(SELLER_PORTAL_DISABLED_MESSAGE);
  const user = await getCurrentUser();
  if (!user?.seller) return actionError("Seller account required.");
  if (!user.seller.isActive) {
    return actionError("Your seller account must be activated by an admin first.");
  }

  const parsedVariants = parseVariants(formString(formData, "variantsJson"));
  if (!parsedVariants) return actionError("Invalid variant data.");

  const parsed = productSchema.safeParse({
    name: formString(formData, "name"),
    description: formString(formData, "description"),
    basePrice: formString(formData, "basePrice"),
    categoryIds: formStrings(formData, "categoryIds"),
    isActive: formBool(formData, "isActive"),
    isFeatured: formBool(formData, "isFeatured"),
    variants: parsedVariants,
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const productId = formString(formData, "productId");

  const categoryRows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      inArray(
        categories.id,
        parsed.data.categoryIds.length > 0
          ? parsed.data.categoryIds
          : ["00000000-0000-0000-0000-000000000000"],
      ),
    );
  if (categoryRows.length !== parsed.data.categoryIds.length) {
    return actionError("One or more selected categories are invalid.");
  }

  const uploadedImages: string[] = [];
  const files = formData
    .getAll("images")
    .filter((value): value is File => value instanceof File && value.size > 0)
    .slice(0, 8);
  try {
    for (const file of files) {
      uploadedImages.push(await saveUploadedImage(file));
    }
  } catch (error) {
    if (error instanceof ApiError) return actionError(error.message);
    return actionError("Could not upload one of the images.");
  }

  try {
    if (productId) {
      const [existing] = await db
        .select()
        .from(products)
        .where(
          and(
            eq(products.id, productId),
            eq(products.sellerId, user.seller.id),
            sql`${products.deletedAt} is null`,
          ),
        )
        .limit(1);
      if (!existing) return actionError("Product not found.");

      await db.transaction(async (tx) => {
        await tx
          .update(products)
          .set({
            name: parsed.data.name,
            description: parsed.data.description,
            basePrice: parsed.data.basePrice,
            isActive: parsed.data.isActive ?? true,
            isFeatured: parsed.data.isFeatured ?? false,
            updatedAt: new Date(),
          })
          .where(eq(products.id, productId));

        await tx
          .delete(productCategories)
          .where(eq(productCategories.productId, productId));
        if (parsed.data.categoryIds.length > 0) {
          await tx.insert(productCategories).values(
            parsed.data.categoryIds.map((categoryId) => ({
              productId,
              categoryId,
            })),
          );
        }

        const existingVariants = await tx
          .select()
          .from(productVariants)
          .where(eq(productVariants.productId, productId));
        const existingById = new Map(
          existingVariants.map((variant) => [variant.id, variant]),
        );
        const keptIds: string[] = [];

        for (const variant of parsed.data.variants) {
          if (variant.id && existingById.has(variant.id)) {
            keptIds.push(variant.id);
            await tx
              .update(productVariants)
              .set({
                sku: variant.sku,
                attributes: variant.attributes,
                priceOverride: variant.priceOverride || null,
                isActive: true,
                updatedAt: new Date(),
              })
              .where(eq(productVariants.id, variant.id));
          } else {
            await tx.insert(productVariants).values({
              productId,
              sku: variant.sku,
              attributes: variant.attributes,
              priceOverride: variant.priceOverride || null,
              stockQuantity: variant.stockQuantity,
              isActive: true,
            });
          }
        }

        for (const variant of existingVariants) {
          if (!keptIds.includes(variant.id)) {
            await tx
              .update(productVariants)
              .set({ isActive: false, updatedAt: new Date() })
              .where(eq(productVariants.id, variant.id));
          }
        }

        if (uploadedImages.length > 0) {
          await tx.insert(productImages).values(
            uploadedImages.map((imageUrl, index) => ({
              productId,
              imageUrl,
              position: index,
              isPrimary: false,
            })),
          );
        }
      });

      await recordAudit({
        userId: user.id,
        action: "product_updated",
        entityType: "product",
        entityId: productId,
        newValues: { name: parsed.data.name, price: parsed.data.basePrice },
      });

      revalidatePath("/seller/products");
      revalidatePath(`/seller/products/${productId}/edit`);
      revalidatePath(`/products/${existing.slug}`);
      revalidatePath("/products");
      redirect(`/seller/products/${productId}/edit?saved=1`);
    }

    const slug = uniqueSlug(parsed.data.name);
    const createdId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({
          sellerId: user.seller!.id,
          name: parsed.data.name,
          slug,
          description: parsed.data.description,
          basePrice: parsed.data.basePrice,
          isActive: parsed.data.isActive ?? true,
          isFeatured: parsed.data.isFeatured ?? false,
        })
        .returning({ id: products.id });

      if (parsed.data.categoryIds.length > 0) {
        await tx.insert(productCategories).values(
          parsed.data.categoryIds.map((categoryId) => ({
            productId: created.id,
            categoryId,
          })),
        );
      }

      if (uploadedImages.length > 0) {
        await tx.insert(productImages).values(
          uploadedImages.map((imageUrl, index) => ({
            productId: created.id,
            imageUrl,
            position: index,
            isPrimary: index === 0,
          })),
        );
      }

      for (const variant of parsed.data.variants) {
        const [createdVariant] = await tx
          .insert(productVariants)
          .values({
            productId: created.id,
            sku: variant.sku,
            attributes: variant.attributes,
            priceOverride: variant.priceOverride || null,
            stockQuantity: variant.stockQuantity,
            isActive: true,
          })
          .returning({ id: productVariants.id });

        if (variant.stockQuantity > 0) {
          await tx.insert(inventoryMovements).values({
            variantId: createdVariant.id,
            sellerId: user.seller!.id,
            movementType: "stock_added",
            quantity: variant.stockQuantity,
            previousStock: 0,
            newStock: variant.stockQuantity,
            reason: "Initial stock",
            performedBy: user.id,
          });
        }
      }

      return created.id;
    });

    await recordAudit({
      userId: user.id,
      action: "product_created",
      entityType: "product",
      entityId: createdId,
      newValues: { name: parsed.data.name, price: parsed.data.basePrice },
    });

    revalidatePath("/seller/products");
    revalidatePath("/products");
    redirect(`/seller/products/${createdId}/edit?saved=1`);
  } catch (error) {
    if (error instanceof ApiError) return actionError(error.message);
    if (error && typeof error === "object" && "code" in error) {
      return actionError("A product with the same SKU already exists.");
    }
    throw error;
  }
}

export async function toggleProductActiveAction(formData: FormData) {
  if (!SELLER_PORTAL_ENABLED) return;
  const user = await getCurrentUser();
  if (!user?.seller || !user.seller.isActive) return;

  const productId = formString(formData, "productId");
  if (!productId) return;

  const [product] = await db
    .select({ isActive: products.isActive })
    .from(products)
    .where(
      and(eq(products.id, productId), eq(products.sellerId, user.seller.id)),
    )
    .limit(1);
  if (!product) return;

  await db
    .update(products)
    .set({ isActive: !product.isActive, updatedAt: new Date() })
    .where(eq(products.id, productId));

  await recordAudit({
    userId: user.id,
    action: product.isActive ? "product_deactivated" : "product_activated",
    entityType: "product",
    entityId: productId,
    oldValues: { isActive: product.isActive },
    newValues: { isActive: !product.isActive },
  });

  revalidatePath("/seller/products");
  revalidatePath("/products");
}

export async function softDeleteProductAction(formData: FormData) {
  if (!SELLER_PORTAL_ENABLED) return;
  const user = await getCurrentUser();
  if (!user?.seller || !user.seller.isActive) return;

  const productId = formString(formData, "productId");
  if (!productId) return;

  const [product] = await db
    .select({ id: products.id, slug: products.slug })
    .from(products)
    .where(
      and(eq(products.id, productId), eq(products.sellerId, user.seller.id)),
    )
    .limit(1);
  if (!product) return;

  await db
    .update(products)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(eq(products.id, productId));

  await recordAudit({
    userId: user.id,
    action: "product_deleted",
    entityType: "product",
    entityId: productId,
  });

  revalidatePath("/seller/products");
  revalidatePath("/products");
  redirect("/seller/products?deleted=1");
}

export async function deleteProductImageAction(formData: FormData) {
  if (!SELLER_PORTAL_ENABLED) return;
  const user = await getCurrentUser();
  if (!user?.seller) return;

  const imageId = formString(formData, "imageId");
  if (!imageId) return;

  const [image] = await db
    .select({ id: productImages.id, productId: productImages.productId })
    .from(productImages)
    .innerJoin(products, eq(productImages.productId, products.id))
    .where(
      and(
        eq(productImages.id, imageId),
        eq(products.sellerId, user.seller.id),
      ),
    )
    .limit(1);
  if (!image) return;

  await db.delete(productImages).where(eq(productImages.id, imageId));
  revalidatePath(`/seller/products/${image.productId}/edit`);
}

export async function adjustInventoryAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  if (!SELLER_PORTAL_ENABLED) return actionError(SELLER_PORTAL_DISABLED_MESSAGE);
  const user = await getCurrentUser();
  if (!user?.seller) return actionError("Seller account required.");
  if (!user.seller.isActive) return actionError("Your seller account is not active.");

  const parsed = inventoryAdjustmentSchema.safeParse({
    variantId: formString(formData, "variantId"),
    quantity: formString(formData, "quantity"),
    operation: formString(formData, "operation"),
    reason: formString(formData, "reason"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const [variant] = await db
    .select({
      id: productVariants.id,
      stock: productVariants.stockQuantity,
      productId: productVariants.productId,
      sellerId: products.sellerId,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(
      and(
        eq(productVariants.id, parsed.data.variantId),
        eq(products.sellerId, user.seller.id),
      ),
    )
    .limit(1);
  if (!variant) return actionError("Variant not found.");

  if (parsed.data.operation === "remove" && parsed.data.quantity > variant.stock) {
    return actionError(`Only ${variant.stock} unit(s) in stock.`);
  }

  const delta =
    parsed.data.operation === "add"
      ? parsed.data.quantity
      : -parsed.data.quantity;

  const [updated] = await db
    .update(productVariants)
    .set({
      stockQuantity: sql`${productVariants.stockQuantity} + ${delta}`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(productVariants.id, variant.id),
        parsed.data.operation === "remove"
          ? sql`${productVariants.stockQuantity} >= ${parsed.data.quantity}`
          : sql`true`,
      ),
    )
    .returning({ stock: productVariants.stockQuantity });

  if (!updated) return actionError("Stock changed. Refresh and try again.");

  await db.insert(inventoryMovements).values({
    variantId: variant.id,
    sellerId: user.seller.id,
    movementType:
      parsed.data.operation === "add" ? "stock_added" : "stock_removed",
    quantity: parsed.data.quantity,
    previousStock: variant.stock,
    newStock: updated.stock,
    reason: parsed.data.reason || "Manual adjustment",
    performedBy: user.id,
  });

  await recordAudit({
    userId: user.id,
    action: "inventory_adjusted",
    entityType: "product_variant",
    entityId: variant.id,
    oldValues: { stock: variant.stock },
    newValues: { stock: updated.stock },
  });

  revalidatePath(`/seller/products/${variant.productId}/edit`);
  revalidatePath("/seller/products");
  return actionSuccess("Stock updated.");
}
