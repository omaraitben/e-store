"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { sellerOrders } from "@/lib/db/schema";
import { ApiError, actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { formString } from "@/lib/form";
import { transitionSellerOrder } from "@/lib/order-service";
import { recordAudit } from "@/lib/audit";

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
