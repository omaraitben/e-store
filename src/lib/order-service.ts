import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  inventoryMovements,
  notifications,
  orderStatusHistory,
  orders,
  productVariants,
  sellerOrderItems,
  sellerOrders,
  sellers,
} from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import {
  aggregateOrderStatus,
  canTransitionSellerOrder,
  CUSTOMER_CANCELLABLE_STATUSES,
  type SellerOrderStatus,
} from "@/lib/orders";

type TransitionInput = {
  sellerOrderId: string;
  newStatus: SellerOrderStatus;
  actorUserId: string;
  reason?: string;
  sellerId?: string;
  asCustomer?: boolean;
};

export async function transitionSellerOrder(input: TransitionInput) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select id from seller_orders where id = ${input.sellerOrderId} for update`,
    );

    const [sellerOrder] = await tx
      .select()
      .from(sellerOrders)
      .where(eq(sellerOrders.id, input.sellerOrderId))
      .limit(1);
    if (!sellerOrder) throw new ApiError("Order not found.", 404);

    const [parentOrder] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, sellerOrder.orderId))
      .limit(1);
    if (!parentOrder) throw new ApiError("Order not found.", 404);

    if (input.sellerId && sellerOrder.sellerId !== input.sellerId) {
      throw new ApiError("You do not have access to this order.", 403);
    }
    if (input.asCustomer && parentOrder.userId !== input.actorUserId) {
      throw new ApiError("You do not have access to this order.", 403);
    }

    const current = sellerOrder.status as SellerOrderStatus;

    if (input.asCustomer) {
      if (
        input.newStatus !== "cancelled" ||
        !CUSTOMER_CANCELLABLE_STATUSES.includes(current)
      ) {
        throw new ApiError(
          "This order can no longer be cancelled. Contact the seller instead.",
          400,
        );
      }
    } else if (!canTransitionSellerOrder(current, input.newStatus)) {
      throw new ApiError(
        `Cannot change status from ${current} to ${input.newStatus}.`,
        400,
      );
    }

    const now = new Date();
    await tx
      .update(sellerOrders)
      .set({
        status: input.newStatus,
        updatedAt: now,
        sellerConfirmedAt:
          input.newStatus === "confirmed" ? now : sellerOrder.sellerConfirmedAt,
        rejectedReason:
          input.newStatus === "rejected" || input.newStatus === "cancelled"
            ? input.reason || null
            : sellerOrder.rejectedReason,
      })
      .where(eq(sellerOrders.id, sellerOrder.id));

    await tx.insert(orderStatusHistory).values({
      sellerOrderId: sellerOrder.id,
      oldStatus: current,
      newStatus: input.newStatus,
      changedBy: input.actorUserId,
      reason: input.reason || null,
    });

    if (input.newStatus === "rejected" || input.newStatus === "cancelled") {
      const items = await tx
        .select({
          variantId: sellerOrderItems.variantId,
          quantity: sellerOrderItems.quantity,
          productName: sellerOrderItems.productNameSnapshot,
        })
        .from(sellerOrderItems)
        .where(eq(sellerOrderItems.sellerOrderId, sellerOrder.id));

      for (const item of items) {
        if (!item.variantId) continue;
        const [updated] = await tx
          .update(productVariants)
          .set({
            stockQuantity: sql`${productVariants.stockQuantity} + ${item.quantity}`,
            updatedAt: now,
          })
          .where(eq(productVariants.id, item.variantId))
          .returning({ stock: productVariants.stockQuantity });

        if (updated) {
          await tx.insert(inventoryMovements).values({
            variantId: item.variantId,
            sellerId: sellerOrder.sellerId,
            sellerOrderId: sellerOrder.id,
            movementType: "released",
            quantity: item.quantity,
            previousStock: updated.stock - item.quantity,
            newStock: updated.stock,
            reason: `Order ${sellerOrder.orderReference} ${input.newStatus}`,
            performedBy: input.actorUserId,
          });
        }
      }
    }

    const statusRows = await tx
      .select({ status: sellerOrders.status })
      .from(sellerOrders)
      .where(eq(sellerOrders.orderId, sellerOrder.orderId));

    const aggregate = aggregateOrderStatus(
      statusRows.map((row) => row.status as SellerOrderStatus),
    );

    if (aggregate !== parentOrder.status) {
      await tx
        .update(orders)
        .set({ status: aggregate, updatedAt: now })
        .where(eq(orders.id, sellerOrder.orderId));
      await tx.insert(orderStatusHistory).values({
        orderId: sellerOrder.orderId,
        oldStatus: parentOrder.status,
        newStatus: aggregate,
        changedBy: input.actorUserId,
        reason: "Aggregated from seller orders",
      });
    }

    const [sellerRow] = await tx
      .select({ userId: sellers.userId, storeName: sellers.storeName })
      .from(sellers)
      .where(eq(sellers.id, sellerOrder.sellerId))
      .limit(1);

    if (parentOrder.userId) {
      await tx.insert(notifications).values({
        userId: parentOrder.userId,
        title: `Seller order ${input.newStatus}`,
        message: `${sellerRow?.storeName ?? "A seller"} updated order ${sellerOrder.orderReference} to ${input.newStatus}.`,
        notificationType: `order_${input.newStatus === "delivered" ? "delivered" : input.newStatus === "shipped" ? "shipped" : input.newStatus === "confirmed" ? "confirmed" : input.newStatus === "rejected" ? "rejected" : "cancelled"}`,
        relatedEntityType: "seller_order",
        relatedEntityId: sellerOrder.id,
      });
    }

    if (sellerRow && input.asCustomer) {
      await tx.insert(notifications).values({
        userId: sellerRow.userId,
        title: "Order cancelled by customer",
        message: `Order ${sellerOrder.orderReference} was cancelled by the customer.${input.reason ? ` Reason: ${input.reason}` : ""}`,
        notificationType: "order_cancelled",
        relatedEntityType: "seller_order",
        relatedEntityId: sellerOrder.id,
      });
    }

    return {
      sellerOrderId: sellerOrder.id,
      sellerOrderReference: sellerOrder.orderReference,
      status: input.newStatus,
      parentStatus: aggregate,
    };
  });
}

export async function markWhatsAppInitiated(userId: string, sellerOrderId: string) {
  const [row] = await db
    .select({
      sellerOrderId: sellerOrders.id,
      orderUserId: orders.userId,
      initiatedAt: sellerOrders.whatsappInitiatedAt,
    })
    .from(sellerOrders)
    .innerJoin(orders, eq(sellerOrders.orderId, orders.id))
    .where(eq(sellerOrders.id, sellerOrderId))
    .limit(1);

  if (!row || row.orderUserId !== userId) {
    throw new ApiError("Order not found.", 404);
  }

  if (!row.initiatedAt) {
    await db
      .update(sellerOrders)
      .set({
        whatsappMessageGenerated: true,
        whatsappInitiatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(sellerOrders.id, sellerOrderId),
          eq(sellerOrders.status, "pending"),
        ),
      );
  }
}
