import { and, eq, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  cartItems,
  carts,
  cities,
  couponUsages,
  coupons,
  inventoryMovements,
  notifications,
  orderStatusHistory,
  orders,
  paymentMethods,
  payments,
  productVariants,
  products,
  sellerOrderItems,
  sellerOrders,
  sellers,
} from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import {
  addMoney,
  calculateDiscount,
  fromCents,
  multiplyMoney,
  subtractMoney,
  toCents,
} from "@/lib/money";
import { buildOrderReference } from "@/lib/slug";

export type CheckoutData = {
  customerName: string;
  customerPhone: string;
  cityId: string;
  address: string;
  customerNote?: string;
  couponCode?: string;
  paymentMethodId?: string;
};

type GroupedItem = {
  sellerId: string;
  sellerUserId: string;
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  attributes: Record<string, unknown>;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
};

export type PlaceOrderResult = {
  orderId: string;
  orderReference: string;
  sellerOrderIds: string[];
  total: string;
};

export async function placeOrder(
  userId: string,
  input: CheckoutData,
): Promise<PlaceOrderResult> {
  return db.transaction(async (tx) => {
    const [cart] = await tx
      .select({ id: carts.id })
      .from(carts)
      .where(eq(carts.userId, userId))
      .limit(1);
    if (!cart) throw new ApiError("Your cart is empty.", 400);

    const rows = await tx
      .select({
        quantity: cartItems.quantity,
        productId: products.id,
        productName: products.name,
        productActive: products.isActive,
        productDeletedAt: products.deletedAt,
        basePrice: products.basePrice,
        sellerId: sellers.id,
        sellerUserId: sellers.userId,
        sellerActive: sellers.isActive,
        sellerWhatsapp: sellers.whatsappNumber,
        variantId: productVariants.id,
        variantActive: productVariants.isActive,
        sku: productVariants.sku,
        attributes: productVariants.attributes,
        priceOverride: productVariants.priceOverride,
        stock: productVariants.stockQuantity,
      })
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
      .where(eq(cartItems.cartId, cart.id));

    if (rows.length === 0) throw new ApiError("Your cart is empty.", 400);

    // Merge legacy duplicate rows for the same variant so an order can never
    // contain the same line twice.
    const groupedRows = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      const lineKey = `${row.productId}:${row.variantId}`;
      const existing = groupedRows.get(lineKey);
      if (existing) {
        existing.quantity += row.quantity;
      } else {
        groupedRows.set(lineKey, { ...row });
      }
    }
    const uniqueRows = [...groupedRows.values()];

    const items: GroupedItem[] = [];
    let subtotal = "0.00";

    for (const row of uniqueRows) {
      if (!row.productActive || row.productDeletedAt) {
        throw new ApiError(`"${row.productName}" is no longer available.`, 400);
      }
      if (!row.sellerActive) {
        throw new ApiError(
          `The seller for "${row.productName}" is not accepting orders.`,
          400,
        );
      }
      if (!row.variantActive) {
        throw new ApiError(`"${row.productName}" has an unavailable option.`, 400);
      }
      if (row.quantity > row.stock) {
        throw new ApiError(
          `Only ${row.stock} unit(s) of "${row.productName}" are available.`,
          400,
        );
      }
      const unitPrice = row.priceOverride ?? row.basePrice;
      const lineTotal = multiplyMoney(unitPrice, row.quantity);
      subtotal = addMoney(subtotal, lineTotal);
      items.push({
        sellerId: row.sellerId,
        sellerUserId: row.sellerUserId,
        productId: row.productId,
        variantId: row.variantId,
        productName: row.productName,
        sku: row.sku,
        attributes: (row.attributes ?? {}) as Record<string, unknown>,
        quantity: row.quantity,
        unitPrice,
        lineTotal,
      });
    }

    const [city] = await tx
      .select()
      .from(cities)
      .where(and(eq(cities.id, input.cityId), eq(cities.isActive, true)))
      .limit(1);
    if (!city) throw new ApiError("Choose a valid delivery city.", 400);

    let discountAmount = "0.00";
    let appliedCoupon: typeof coupons.$inferSelect | null = null;

    if (input.couponCode) {
      const code = input.couponCode.trim().toUpperCase();
      const [coupon] = await tx
        .select()
        .from(coupons)
        .where(eq(coupons.code, code))
        .limit(1);
      if (!coupon) throw new ApiError("This coupon is not valid.", 400);

      await tx.execute(sql`select id from coupons where id = ${coupon.id} for update`);

      const now = new Date();
      if (!coupon.isActive || coupon.startsAt > now || coupon.expiresAt < now) {
        throw new ApiError("This coupon is not valid.", 400);
      }
      if (toCents(subtotal) < toCents(coupon.minOrderAmount)) {
        throw new ApiError(
          `This coupon requires a minimum order of ${coupon.minOrderAmount}.`,
          400,
        );
      }

      const usageRows = await tx
        .select({ count: sql<string>`count(*)` })
        .from(couponUsages)
        .where(eq(couponUsages.couponId, coupon.id));
      const totalUsage = Number(usageRows[0]?.count ?? 0);
      if (coupon.usageLimit !== null && totalUsage >= coupon.usageLimit) {
        throw new ApiError("This coupon has reached its usage limit.", 400);
      }

      const perUserRows = await tx
        .select({ count: sql<string>`count(*)` })
        .from(couponUsages)
        .where(
          and(
            eq(couponUsages.couponId, coupon.id),
            eq(couponUsages.userId, userId),
          ),
        );
      const userUsage = Number(perUserRows[0]?.count ?? 0);
      if (coupon.perUserLimit !== null && userUsage >= coupon.perUserLimit) {
        throw new ApiError("You have already used this coupon.", 400);
      }

      discountAmount = calculateDiscount(
        subtotal,
        coupon.discountType as "percentage" | "fixed",
        coupon.discountAmount,
        coupon.maxDiscountAmount,
      );
      appliedCoupon = coupon;
    }

    const sellerGroups = new Map<string, GroupedItem[]>();
    for (const item of items) {
      const group = sellerGroups.get(item.sellerId) ?? [];
      group.push(item);
      sellerGroups.set(item.sellerId, group);
    }

    const deliveryFee = city.deliveryFee;
    const total = fromCents(
      Math.max(0, toCents(subtotal) + toCents(deliveryFee) - toCents(discountAmount)),
    );
    const orderReference = buildOrderReference("ORD");

    const [order] = await tx
      .insert(orders)
      .values({
        orderReference,
        userId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        cityId: city.id,
        cityNameSnapshot: city.name,
        deliveryAddressSnapshot: input.address,
        customerNote: input.customerNote || null,
        subtotal,
        deliveryFee,
        discountAmount,
        total,
        status: "pending",
      })
      .returning({ id: orders.id });

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      oldStatus: null,
      newStatus: "pending",
      changedBy: userId,
      reason: "Order created",
    });

    const sellerOrderIds: string[] = [];
    const sellerNotificationRows: {
      userId: string;
      sellerOrderId: string;
      reference: string;
    }[] = [];

    for (const [sellerId, group] of sellerGroups) {
      const sellerSubtotal = group.reduce(
        (sum, item) => addMoney(sum, item.lineTotal),
        "0.00",
      );
      const [sellerRow] = await tx
        .select({ whatsapp: sellers.whatsappNumber, userId: sellers.userId })
        .from(sellers)
        .where(eq(sellers.id, sellerId))
        .limit(1);
      if (!sellerRow) throw new ApiError("Seller not found.", 400);

      const sellerReference = buildOrderReference("SO");
      const [sellerOrder] = await tx
        .insert(sellerOrders)
        .values({
          orderId: order.id,
          sellerId,
          orderReference: sellerReference,
          status: "pending",
          subtotal: sellerSubtotal,
          deliveryFee: "0.00",
          discountAmount: "0.00",
          total: sellerSubtotal,
          sellerWhatsappSnapshot: sellerRow.whatsapp,
        })
        .returning({ id: sellerOrders.id });

      sellerOrderIds.push(sellerOrder.id);
      sellerNotificationRows.push({
        userId: sellerRow.userId,
        sellerOrderId: sellerOrder.id,
        reference: sellerReference,
      });

      await tx.insert(orderStatusHistory).values({
        sellerOrderId: sellerOrder.id,
        oldStatus: null,
        newStatus: "pending",
        changedBy: userId,
        reason: "Seller order created",
      });

      for (const item of group) {
        await tx.insert(sellerOrderItems).values({
          sellerOrderId: sellerOrder.id,
          productId: item.productId,
          variantId: item.variantId,
          productNameSnapshot: item.productName,
          skuSnapshot: item.sku,
          variantAttributesSnapshot: item.attributes,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.lineTotal,
        });

        const [updated] = await tx
          .update(productVariants)
          .set({
            stockQuantity: sql`${productVariants.stockQuantity} - ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(productVariants.id, item.variantId),
              gte(productVariants.stockQuantity, item.quantity),
            ),
          )
          .returning({ stock: productVariants.stockQuantity });

        if (!updated) {
          throw new ApiError(
            `Stock for "${item.productName}" changed. Please review your cart.`,
            409,
          );
        }

        await tx.insert(inventoryMovements).values({
          variantId: item.variantId,
          sellerId,
          sellerOrderId: sellerOrder.id,
          movementType: "sold",
          quantity: item.quantity,
          previousStock: updated.stock + item.quantity,
          newStock: updated.stock,
          reason: `Order ${orderReference}`,
          performedBy: userId,
        });
      }
    }

    if (appliedCoupon) {
      await tx.insert(couponUsages).values({
        couponId: appliedCoupon.id,
        userId,
        orderId: order.id,
        discountApplied: discountAmount,
      });
    }

    if (input.paymentMethodId) {
      const [method] = await tx
        .select({ id: paymentMethods.id })
        .from(paymentMethods)
        .where(
          and(
            eq(paymentMethods.id, input.paymentMethodId),
            eq(paymentMethods.isActive, true),
          ),
        )
        .limit(1);
      if (method) {
        await tx.insert(payments).values({
          orderId: order.id,
          paymentMethodId: method.id,
          amount: total,
          status: "pending",
        });
      }
    }

    for (const notification of sellerNotificationRows) {
      await tx.insert(notifications).values({
        userId: notification.userId,
        title: "New seller order",
        message: `You received a new order (${notification.reference}). Confirm or reject it in your dashboard.`,
        notificationType: "order_created",
        relatedEntityType: "seller_order",
        relatedEntityId: notification.sellerOrderId,
      });
    }

    await tx.insert(notifications).values({
      userId,
      title: "Order placed",
      message: `Your order ${orderReference} was created and split into ${sellerOrderIds.length} seller order(s).`,
      notificationType: "order_created",
      relatedEntityType: "order",
      relatedEntityId: order.id,
    });

    await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));

    return {
      orderId: order.id,
      orderReference,
      sellerOrderIds,
      total,
    };
  });
}

export function checkoutSummary(input: {
  subtotal: string;
  deliveryFee: string;
  discount: string;
}) {
  const total = fromCents(
    Math.max(
      0,
      toCents(input.subtotal) +
        toCents(input.deliveryFee) -
        toCents(input.discount),
    ),
  );
  return {
    ...input,
    total,
    afterDiscount: subtractMoney(input.subtotal, input.discount),
  };
}
