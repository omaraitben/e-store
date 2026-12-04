"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { sellerOrders } from "@/lib/db/schema";
import { ApiError, actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { firstError, formString } from "@/lib/form";
import { sellerOrderStatusSchema } from "@/lib/validation";
import { transitionSellerOrder } from "@/lib/order-service";
import { recordAudit } from "@/lib/audit";
import { SELLER_PORTAL_ENABLED } from "@/lib/features";

export async function updateSellerOrderStatusAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  if (!SELLER_PORTAL_ENABLED) {
    return actionError("Seller tools are temporarily unavailable.");
  }
  const user = await getCurrentUser();
  if (!user?.seller) return actionError("Seller account required.");
  if (!user.seller.isActive) {
    return actionError("Your seller account is pending activation.");
  }

  const parsed = sellerOrderStatusSchema.safeParse({
    sellerOrderId: formString(formData, "sellerOrderId"),
    status: formString(formData, "status"),
    reason: formString(formData, "reason"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  if (parsed.data.status === "rejected" && !parsed.data.reason) {
    return actionError("Please provide a reason for rejecting the order.");
  }

  const [owner] = await db
    .select({ orderId: sellerOrders.orderId })
    .from(sellerOrders)
    .where(eq(sellerOrders.id, parsed.data.sellerOrderId))
    .limit(1);
  if (!owner) return actionError("Order not found.");

  try {
    await transitionSellerOrder({
      sellerOrderId: parsed.data.sellerOrderId,
      sellerId: user.seller.id,
      actorUserId: user.id,
      newStatus: parsed.data.status,
      reason: parsed.data.reason || undefined,
    });
  } catch (error) {
    if (error instanceof ApiError) return actionError(error.message);
    throw error;
  }

  await recordAudit({
    userId: user.id,
    action: `seller_order_${parsed.data.status}`,
    entityType: "seller_order",
    entityId: parsed.data.sellerOrderId,
    newValues: {
      status: parsed.data.status,
      reason: parsed.data.reason || null,
    },
  });

  revalidatePath("/seller/orders");
  revalidatePath(`/seller/orders/${parsed.data.sellerOrderId}`);
  revalidatePath(`/orders/${owner.orderId}`);
  revalidatePath("/orders");
  revalidatePath("/seller");
  return actionSuccess(`Order marked ${parsed.data.status}.`);
}

export async function cancelSellerOrderAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("Please sign in again.");

  const sellerOrderId = formString(formData, "sellerOrderId");
  const reason = formString(formData, "reason");
  if (!sellerOrderId) return actionError("Order not found.");

  const [owner] = await db
    .select({ orderId: sellerOrders.orderId })
    .from(sellerOrders)
    .where(eq(sellerOrders.id, sellerOrderId))
    .limit(1);
  if (!owner) return actionError("Order not found.");

  try {
    await transitionSellerOrder({
      sellerOrderId,
      actorUserId: user.id,
      newStatus: "cancelled",
      reason: reason || "Cancelled by customer",
      asCustomer: true,
    });
  } catch (error) {
    if (error instanceof ApiError) return actionError(error.message);
    throw error;
  }

  await recordAudit({
    userId: user.id,
    action: "seller_order_cancelled_by_customer",
    entityType: "seller_order",
    entityId: sellerOrderId,
    newValues: { reason: reason || null },
  });

  revalidatePath("/orders");
  revalidatePath(`/orders/${owner.orderId}`);
  revalidatePath("/seller/orders");
  return actionSuccess("Order cancelled.");
}

export async function recordWhatsAppOpenAction(sellerOrderId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const { markWhatsAppInitiated } = await import("@/lib/order-service");
  try {
    await markWhatsAppInitiated(user.id, sellerOrderId);
    revalidatePath("/orders");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
