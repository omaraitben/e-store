"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { getCurrentUser } from "@/lib/auth/session";
import { placeOrder } from "@/lib/checkout";
import { ApiError, actionError, type ActionResult } from "@/lib/http";
import { firstError, formString } from "@/lib/form";
import { checkoutSchema } from "@/lib/validation";
import { recordAudit } from "@/lib/audit";
import { recordAnalyticsEvent } from "@/lib/analytics";

export async function placeOrderAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("Please sign in again.");

  const parsed = checkoutSchema.safeParse({
    customerName: formString(formData, "customerName"),
    customerPhone: formString(formData, "customerPhone"),
    cityId: formString(formData, "cityId"),
    address: formString(formData, "address"),
    customerNote: formString(formData, "customerNote"),
    couponCode: formString(formData, "couponCode"),
    paymentMethodId: formString(formData, "paymentMethodId"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  let result;
  try {
    result = await placeOrder(user.id, {
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      cityId: parsed.data.cityId,
      address: parsed.data.address,
      customerNote: parsed.data.customerNote || undefined,
      couponCode: parsed.data.couponCode || undefined,
      paymentMethodId: parsed.data.paymentMethodId || undefined,
    });
  } catch (error) {
    if (error instanceof ApiError) return actionError(error.message);
    throw error;
  }

  const cookieStore = await cookies();
  cookieStore.delete("estore_coupon");

  await recordAudit({
    userId: user.id,
    action: "order_created",
    entityType: "order",
    entityId: result.orderId,
    newValues: {
      reference: result.orderReference,
      sellerOrders: result.sellerOrderIds.length,
      total: result.total,
    },
  });
  await recordAnalyticsEvent({
    userId: user.id,
    eventType: "order_created",
    entityType: "order",
    entityId: result.orderId,
    metadata: { total: result.total, sellerOrders: result.sellerOrderIds.length },
  });

  redirect(`/orders/${result.orderId}?placed=1`);
}
