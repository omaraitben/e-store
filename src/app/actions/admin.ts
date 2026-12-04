"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  categories,
  cities,
  coupons,
  notifications,
  paymentMethods,
  products,
  rolePermissions as rolePermissionsTable,
  roles,
  sellers,
  userRoles,
  userSessions,
  users,
} from "@/lib/db/schema";
import { getCurrentUser, hasPermission, type AuthUser } from "@/lib/auth/session";
import { PERMISSIONS, ROLE_NAMES, type RoleName } from "@/lib/permissions";
import { actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { firstError, formBool, formString, formStrings } from "@/lib/form";
import {
  categorySchema,
  citySchema,
  couponSchema,
  paymentMethodSchema,
  rolePermissionsSchema,
} from "@/lib/validation";
import { uniqueSlug } from "@/lib/slug";
import { recordAudit } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

async function currentUserWith(
  permission: (typeof PERMISSIONS)[keyof typeof PERMISSIONS],
): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, permission)) return null;
  return user;
}

export async function toggleUserBanAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.usersBan);
  if (!user) return;

  const userId = formString(formData, "userId");
  if (!userId || userId === user.id) return;

  const [target] = await db
    .select({ isBanned: users.isBanned })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target) return;

  await db
    .update(users)
    .set({ isBanned: !target.isBanned, updatedAt: new Date() })
    .where(eq(users.id, userId));

  if (!target.isBanned) {
    await db
      .update(userSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(userSessions.userId, userId), isNull(userSessions.revokedAt)));
  }

  await recordAudit({
    userId: user.id,
    action: target.isBanned ? "user_unbanned" : "user_banned",
    entityType: "user",
    entityId: userId,
    oldValues: { isBanned: target.isBanned },
    newValues: { isBanned: !target.isBanned },
  });

  revalidatePath("/admin/users");
}

export async function assignUserRoleAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await currentUserWith(PERMISSIONS.rolesManage);
  if (!user) return actionError("You do not have permission to manage roles.");

  const userId = formString(formData, "userId");
  const roleName = formString(formData, "roleName");
  if (!userId || !ROLE_NAMES.includes(roleName as RoleName)) {
    return actionError("Choose a valid role.");
  }

  const [role] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, roleName))
    .limit(1);
  if (!role) return actionError("Role not found.");

  await db
    .insert(userRoles)
    .values({ userId, roleId: role.id, assignedBy: user.id })
    .onConflictDoNothing();

  await recordAudit({
    userId: user.id,
    action: "user_role_assigned",
    entityType: "user",
    entityId: userId,
    newValues: { role: roleName },
  });

  revalidatePath("/admin/users");
  return actionSuccess(`${roleName} role assigned.`);
}

export async function removeUserRoleAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.rolesManage);
  if (!user) return;

  const userId = formString(formData, "userId");
  const roleName = formString(formData, "roleName");
  if (!userId || !roleName) return;
  if (userId === user.id && roleName === "admin") return;

  const [role] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, roleName))
    .limit(1);
  if (!role) return;

  await db
    .delete(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, role.id)));

  await recordAudit({
    userId: user.id,
    action: "user_role_removed",
    entityType: "user",
    entityId: userId,
    oldValues: { role: roleName },
  });

  revalidatePath("/admin/users");
}

export async function setSellerActiveAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.sellersManage);
  if (!user) return;

  const sellerId = formString(formData, "sellerId");
  const activate = formString(formData, "active") === "true";
  if (!sellerId) return;

  const [seller] = await db
    .select({
      id: sellers.id,
      userId: sellers.userId,
      storeName: sellers.storeName,
      isActive: sellers.isActive,
    })
    .from(sellers)
    .where(eq(sellers.id, sellerId))
    .limit(1);
  if (!seller) return;

  await db
    .update(sellers)
    .set({ isActive: activate, updatedAt: new Date() })
    .where(eq(sellers.id, sellerId));

  if (activate) {
    const [sellerRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, "seller"))
      .limit(1);
    if (sellerRole) {
      await db
        .insert(userRoles)
        .values({ userId: seller.userId, roleId: sellerRole.id, assignedBy: user.id })
        .onConflictDoNothing();
    }
  }

  await createNotification({
    userId: seller.userId,
    title: activate ? "Store activated" : "Store deactivated",
    message: activate
      ? `${seller.storeName} has been activated by the platform team.`
      : `${seller.storeName} has been deactivated. Contact the platform team for details.`,
    type: "system",
    relatedEntityType: "seller",
    relatedEntityId: sellerId,
  });

  await recordAudit({
    userId: user.id,
    action: activate ? "seller_activated" : "seller_deactivated",
    entityType: "seller",
    entityId: sellerId,
    oldValues: { isActive: seller.isActive },
    newValues: { isActive: activate },
  });

  revalidatePath("/admin/sellers");
}

export async function saveCategoryAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await currentUserWith(PERMISSIONS.categoriesManage);
  if (!user) return actionError("You do not have permission to manage categories.");

  const parsed = categorySchema.safeParse({
    name: formString(formData, "name"),
    description: formString(formData, "description"),
    parentId: formString(formData, "parentId"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const categoryId = formString(formData, "categoryId");
  const parentId = parsed.data.parentId || null;
  if (categoryId && parentId === categoryId) {
    return actionError("A category cannot be its own parent.");
  }

  if (categoryId) {
    await db
      .update(categories)
      .set({
        name: parsed.data.name,
        description: parsed.data.description || null,
        parentId,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, categoryId));
    await recordAudit({
      userId: user.id,
      action: "category_updated",
      entityType: "category",
      entityId: categoryId,
      newValues: { name: parsed.data.name },
    });
  } else {
    const [created] = await db
      .insert(categories)
      .values({
        name: parsed.data.name,
        slug: uniqueSlug(parsed.data.name),
        description: parsed.data.description || null,
        parentId,
      })
      .returning({ id: categories.id });
    await recordAudit({
      userId: user.id,
      action: "category_created",
      entityType: "category",
      entityId: created.id,
      newValues: { name: parsed.data.name },
    });
  }

  revalidatePath("/admin/categories");
  revalidatePath("/categories");
  return actionSuccess("Category saved.");
}

export async function deleteCategoryAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.categoriesManage);
  if (!user) return;
  const categoryId = formString(formData, "categoryId");
  if (!categoryId) return;

  await db.delete(categories).where(eq(categories.id, categoryId));
  await recordAudit({
    userId: user.id,
    action: "category_deleted",
    entityType: "category",
    entityId: categoryId,
  });
  revalidatePath("/admin/categories");
  revalidatePath("/categories");
}

export async function saveCityAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await currentUserWith(PERMISSIONS.citiesManage);
  if (!user) return actionError("You do not have permission to manage cities.");

  const parsed = citySchema.safeParse({
    name: formString(formData, "name"),
    deliveryFee: formString(formData, "deliveryFee"),
    isActive: formBool(formData, "isActive"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const cityId = formString(formData, "cityId");
  try {
    if (cityId) {
      await db
        .update(cities)
        .set({
          name: parsed.data.name,
          deliveryFee: parsed.data.deliveryFee,
          isActive: parsed.data.isActive ?? true,
          updatedAt: new Date(),
        })
        .where(eq(cities.id, cityId));
    } else {
      await db.insert(cities).values({
        name: parsed.data.name,
        deliveryFee: parsed.data.deliveryFee,
        isActive: parsed.data.isActive ?? true,
      });
    }
  } catch {
    return actionError("A city with this name already exists.");
  }

  await recordAudit({
    userId: user.id,
    action: cityId ? "city_updated" : "city_created",
    entityType: "city",
    entityId: cityId || null,
    newValues: { name: parsed.data.name, deliveryFee: parsed.data.deliveryFee },
  });
  revalidatePath("/admin/cities");
  revalidatePath("/checkout");
  return actionSuccess("City saved.");
}

export async function deleteCityAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.citiesManage);
  if (!user) return;
  const cityId = formString(formData, "cityId");
  if (!cityId) return;

  await db.delete(cities).where(eq(cities.id, cityId));
  await recordAudit({
    userId: user.id,
    action: "city_deleted",
    entityType: "city",
    entityId: cityId,
  });
  revalidatePath("/admin/cities");
  revalidatePath("/checkout");
}

export async function saveCouponAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await currentUserWith(PERMISSIONS.couponsManage);
  if (!user) return actionError("You do not have permission to manage coupons.");

  const parsed = couponSchema.safeParse({
    code: formString(formData, "code"),
    discountType: formString(formData, "discountType"),
    discountAmount: formString(formData, "discountAmount"),
    minOrderAmount: formString(formData, "minOrderAmount") || "0",
    maxDiscountAmount: formString(formData, "maxDiscountAmount"),
    usageLimit: formString(formData, "usageLimit") || undefined,
    perUserLimit: formString(formData, "perUserLimit") || undefined,
    startsAt: formString(formData, "startsAt"),
    expiresAt: formString(formData, "expiresAt"),
    isActive: formBool(formData, "isActive"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const startsAt = new Date(parsed.data.startsAt);
  const expiresAt = new Date(parsed.data.expiresAt);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime())) {
    return actionError("Enter valid start and end dates.");
  }
  if (expiresAt <= startsAt) {
    return actionError("The end date must be after the start date.");
  }

  const couponId = formString(formData, "couponId");
  const values = {
    code: parsed.data.code,
    discountType: parsed.data.discountType,
    discountAmount: parsed.data.discountAmount,
    minOrderAmount: parsed.data.minOrderAmount,
    maxDiscountAmount: parsed.data.maxDiscountAmount || null,
    usageLimit: parsed.data.usageLimit ?? null,
    perUserLimit: parsed.data.perUserLimit ?? null,
    startsAt,
    expiresAt,
    isActive: parsed.data.isActive ?? true,
    updatedAt: new Date(),
  };

  try {
    if (couponId) {
      await db.update(coupons).set(values).where(eq(coupons.id, couponId));
    } else {
      await db.insert(coupons).values(values);
    }
  } catch {
    return actionError("A coupon with this code already exists.");
  }

  await recordAudit({
    userId: user.id,
    action: couponId ? "coupon_updated" : "coupon_created",
    entityType: "coupon",
    entityId: couponId || null,
    newValues: { code: parsed.data.code },
  });
  revalidatePath("/admin/coupons");
  revalidatePath("/checkout");
  return actionSuccess("Coupon saved.");
}

export async function toggleCouponActiveAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.couponsManage);
  if (!user) return;
  const couponId = formString(formData, "couponId");
  if (!couponId) return;

  const [coupon] = await db
    .select({ isActive: coupons.isActive })
    .from(coupons)
    .where(eq(coupons.id, couponId))
    .limit(1);
  if (!coupon) return;

  await db
    .update(coupons)
    .set({ isActive: !coupon.isActive, updatedAt: new Date() })
    .where(eq(coupons.id, couponId));

  await recordAudit({
    userId: user.id,
    action: coupon.isActive ? "coupon_deactivated" : "coupon_activated",
    entityType: "coupon",
    entityId: couponId,
  });
  revalidatePath("/admin/coupons");
}

export async function savePaymentMethodAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await currentUserWith(PERMISSIONS.paymentMethodsManage);
  if (!user) return actionError("You do not have permission to manage payment methods.");

  const parsed = paymentMethodSchema.safeParse({
    name: formString(formData, "name"),
    description: formString(formData, "description"),
    isActive: formBool(formData, "isActive"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const methodId = formString(formData, "methodId");
  try {
    if (methodId) {
      await db
        .update(paymentMethods)
        .set({
          name: parsed.data.name,
          description: parsed.data.description || null,
          isActive: parsed.data.isActive ?? true,
          updatedAt: new Date(),
        })
        .where(eq(paymentMethods.id, methodId));
    } else {
      await db.insert(paymentMethods).values({
        name: parsed.data.name,
        description: parsed.data.description || null,
        isActive: parsed.data.isActive ?? true,
      });
    }
  } catch {
    return actionError("A payment method with this name already exists.");
  }

  await recordAudit({
    userId: user.id,
    action: methodId ? "payment_method_updated" : "payment_method_created",
    entityType: "payment_method",
    entityId: methodId || null,
    newValues: { name: parsed.data.name },
  });
  revalidatePath("/admin/payment-methods");
  revalidatePath("/checkout");
  return actionSuccess("Payment method saved.");
}

export async function togglePaymentMethodActiveAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.paymentMethodsManage);
  if (!user) return;
  const methodId = formString(formData, "methodId");
  if (!methodId) return;

  const [method] = await db
    .select({ isActive: paymentMethods.isActive })
    .from(paymentMethods)
    .where(eq(paymentMethods.id, methodId))
    .limit(1);
  if (!method) return;

  await db
    .update(paymentMethods)
    .set({ isActive: !method.isActive, updatedAt: new Date() })
    .where(eq(paymentMethods.id, methodId));

  await recordAudit({
    userId: user.id,
    action: method.isActive
      ? "payment_method_deactivated"
      : "payment_method_activated",
    entityType: "payment_method",
    entityId: methodId,
  });
  revalidatePath("/admin/payment-methods");
}

export async function toggleAdminProductAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.productsModerate);
  if (!user) return;
  const productId = formString(formData, "productId");
  if (!productId) return;

  const [product] = await db
    .select({ isActive: products.isActive, slug: products.slug })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) return;

  await db
    .update(products)
    .set({ isActive: !product.isActive, updatedAt: new Date() })
    .where(eq(products.id, productId));

  await recordAudit({
    userId: user.id,
    action: product.isActive ? "product_deactivated_by_admin" : "product_activated_by_admin",
    entityType: "product",
    entityId: productId,
  });
  revalidatePath("/admin/products");
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/products");
}

export async function updateRolePermissionsAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await currentUserWith(PERMISSIONS.rolesManage);
  if (!user) return actionError("You do not have permission to manage role permissions.");

  const parsed = rolePermissionsSchema.safeParse({
    roleId: formString(formData, "roleId"),
    permissionIds: formStrings(formData, "permissionIds"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const [role] = await db
    .select({ name: roles.name })
    .from(roles)
    .where(eq(roles.id, parsed.data.roleId))
    .limit(1);
  if (!role) return actionError("Role not found.");
  if (role.name === "admin") {
    return actionError("The admin role always has all permissions.");
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(rolePermissionsTable)
      .where(eq(rolePermissionsTable.roleId, parsed.data.roleId));
    if (parsed.data.permissionIds.length > 0) {
      await tx.insert(rolePermissionsTable).values(
        parsed.data.permissionIds.map((permissionId) => ({
          roleId: parsed.data.roleId,
          permissionId,
        })),
      );
    }
  });

  await recordAudit({
    userId: user.id,
    action: "role_permissions_updated",
    entityType: "role",
    entityId: parsed.data.roleId,
    newValues: { permissionCount: parsed.data.permissionIds.length },
  });

  revalidatePath("/admin/roles");
  return actionSuccess(`Permissions updated for ${role.name}.`);
}

export async function deleteAdminProductAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.productsModerate);
  if (!user) return;
  const productId = formString(formData, "productId");
  if (!productId) return;

  const [product] = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  await db
    .update(products)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(eq(products.id, productId));

  await recordAudit({
    userId: user.id,
    action: "product_deleted_by_admin",
    entityType: "product",
    entityId: productId,
  });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  if (product) revalidatePath(`/products/${product.slug}`);
}

export async function notifyAllUsersAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await currentUserWith(PERMISSIONS.notificationsManage);
  if (!user) return actionError("You do not have permission to send notifications.");

  const title = formString(formData, "title").trim();
  const message = formString(formData, "message").trim();
  if (title.length < 2 || message.length < 2) {
    return actionError("Enter a title and message.");
  }

  const recipients = await db.select({ id: users.id }).from(users);
  if (recipients.length > 0) {
    await db.insert(notifications).values(
      recipients.map((recipient) => ({
        userId: recipient.id,
        title,
        message,
        notificationType: "system",
      })),
    );
  }

  await recordAudit({
    userId: user.id,
    action: "broadcast_notification_sent",
    entityType: "notification",
    newValues: { title, recipients: recipients.length },
  });

  revalidatePath("/admin");
  return actionSuccess(`Notification sent to ${recipients.length} user(s).`);
}

export async function removeRoleFromAllUsersAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.rolesManage);
  if (!user) return;
  const roleName = formString(formData, "roleName");
  if (!roleName || roleName === "admin") return;

  const [role] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, roleName))
    .limit(1);
  if (!role) return;

  await db.delete(userRoles).where(eq(userRoles.roleId, role.id));
  revalidatePath("/admin/users");
}

export async function toggleCityActiveAction(formData: FormData) {
  const user = await currentUserWith(PERMISSIONS.citiesManage);
  if (!user) return;
  const cityId = formString(formData, "cityId");
  if (!cityId) return;

  const [city] = await db
    .select({ isActive: cities.isActive })
    .from(cities)
    .where(eq(cities.id, cityId))
    .limit(1);
  if (!city) return;

  await db
    .update(cities)
    .set({ isActive: !city.isActive, updatedAt: new Date() })
    .where(eq(cities.id, cityId));

  await recordAudit({
    userId: user.id,
    action: city.isActive ? "city_deactivated" : "city_activated",
    entityType: "city",
    entityId: cityId,
  });
  revalidatePath("/admin/cities");
  revalidatePath("/checkout");
}
