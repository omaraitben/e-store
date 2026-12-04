import { sqlClient } from "@/lib/db";
import { buildPagination, type Pagination } from "@/lib/http";
import { SELLER_ORDER_TRANSITIONS, type SellerOrderStatus } from "@/lib/orders";
import { buildSellerOrderMessage, buildWhatsAppLink } from "@/lib/whatsapp";

export type CustomerOrderListItem = {
  id: string;
  reference: string;
  status: string;
  total: string;
  createdAt: string;
  sellerOrderCount: number;
  itemCount: number;
};

export type OrderItemView = {
  id: string;
  productName: string;
  sku: string | null;
  attributes: Record<string, unknown>;
  quantity: number;
  unitPrice: string;
  subtotal: string;
  orderItemId: string;
  productId: string | null;
  variantId: string | null;
};

export type SellerOrderView = {
  id: string;
  reference: string;
  status: string;
  subtotal: string;
  deliveryFee: string;
  discountAmount: string;
  total: string;
  storeName: string;
  sellerWhatsappSnapshot: string;
  whatsappInitiatedAt: string | null;
  sellerConfirmedAt: string | null;
  rejectedReason: string | null;
  createdAt: string;
  items: OrderItemView[];
  whatsappLink: string;
  allowedTransitions: SellerOrderStatus[];
};

export type CustomerOrderDetail = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  cityName: string;
  deliveryAddress: string;
  customerNote: string | null;
  subtotal: string;
  deliveryFee: string;
  discountAmount: string;
  total: string;
  createdAt: string;
  userId: string | null;
  sellerOrders: SellerOrderView[];
};

type SellerOrderRow = {
  id: string;
  reference: string;
  status: string;
  subtotal: string;
  deliveryFee: string;
  discountAmount: string;
  total: string;
  storeName: string;
  sellerWhatsappSnapshot: string;
  whatsappInitiatedAt: string | null;
  sellerConfirmedAt: string | null;
  rejectedReason: string | null;
  createdAt: string;
};

export async function listCustomerOrders(
  userId: string,
  page: number,
  pageSize: number,
): Promise<{ items: CustomerOrderListItem[]; pagination: Pagination }> {
  const offset = (page - 1) * pageSize;
  const rows = await sqlClient.unsafe<
    {
      id: string;
      reference: string;
      status: string;
      total: string;
      createdAt: string;
      sellerOrderCount: number;
      itemCount: number;
    }[]
  >(
    `select o.id, o.order_reference as reference, o.status, o.total::text as total,
            o.created_at as "createdAt",
            (select count(*)::int from seller_orders so where so.order_id = o.id) as "sellerOrderCount",
            (select coalesce(sum(soi.quantity), 0)::int from seller_order_items soi
             join seller_orders so on so.id = soi.seller_order_id
             where so.order_id = o.id) as "itemCount"
     from orders o where o.user_id = $1
     order by o.created_at desc
     limit $2 offset $3`,
    [userId, pageSize, offset],
  );
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from orders where user_id = $1`,
    [userId],
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      reference: row.reference,
      status: row.status,
      total: row.total,
      createdAt: String(row.createdAt),
      sellerOrderCount: row.sellerOrderCount,
      itemCount: row.itemCount,
    })),
    pagination: buildPagination(page, pageSize, Number(countRows[0]?.count ?? 0)),
  };
}

async function loadSellerOrdersFor(
  condition: { column: "orderId" | "id"; value: string },
  customerInfo: {
    customerName: string;
    customerPhone: string;
    cityName: string;
    deliveryAddress: string;
    customerNote: string | null;
  },
): Promise<SellerOrderView[]> {
  const column = condition.column === "orderId" ? "so.order_id" : "so.id";
  const rows = await sqlClient.unsafe<SellerOrderRow[]>(
    `select so.id, so.order_reference as reference, so.status,
            so.subtotal::text as subtotal, so.delivery_fee::text as "deliveryFee",
            so.discount_amount::text as "discountAmount", so.total::text as total,
            s.store_name as "storeName",
            so.seller_whatsapp_snapshot as "sellerWhatsappSnapshot",
            so.whatsapp_initiated_at as "whatsappInitiatedAt",
            so.seller_confirmed_at as "sellerConfirmedAt",
            so.rejected_reason as "rejectedReason",
            so.created_at as "createdAt"
     from seller_orders so join sellers s on s.id = so.seller_id
     where ${column} = $1
     order by s.store_name asc`,
    [condition.value],
  );

  const sellerOrderIds = rows.map((row) => row.id);
  const itemRows = sellerOrderIds.length
    ? await sqlClient.unsafe<
        {
          id: string;
          sellerOrderId: string;
          productName: string;
          sku: string | null;
          attributes: Record<string, unknown>;
          quantity: number;
          unitPrice: string;
          subtotal: string;
          productId: string | null;
          variantId: string | null;
        }[]
      >(
        `select id, seller_order_id as "sellerOrderId",
                product_name_snapshot as "productName", sku_snapshot as sku,
                variant_attributes_snapshot as attributes, quantity,
                unit_price::text as "unitPrice", subtotal::text as subtotal,
                product_id as "productId", variant_id as "variantId"
         from seller_order_items
         where seller_order_id = any($1::uuid[])
         order by created_at asc`,
        [sellerOrderIds],
      )
    : [];

  return rows.map((row) => {
    const items: OrderItemView[] = itemRows
      .filter((item) => item.sellerOrderId === row.id)
      .map((item) => ({
        id: item.id,
        orderItemId: item.id,
        productName: item.productName,
        sku: item.sku,
        attributes: item.attributes ?? {},
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
        productId: item.productId,
        variantId: item.variantId,
      }));

    const message = buildSellerOrderMessage({
      sellerOrderReference: row.reference,
      storeName: row.storeName,
      items: items.map((item) => ({
        productName: item.productName,
        attributes: item.attributes,
        quantity: item.quantity,
        lineTotal: item.subtotal,
      })),
      subtotal: row.subtotal,
      deliveryFee: "0.00",
      total: row.total,
      customerName: customerInfo.customerName,
      customerPhone: customerInfo.customerPhone,
      deliveryAddress: customerInfo.deliveryAddress,
      cityName: customerInfo.cityName,
      customerNote: customerInfo.customerNote,
    });

    const status = row.status as SellerOrderStatus;
    return {
      id: row.id,
      reference: row.reference,
      status: row.status,
      subtotal: row.subtotal,
      deliveryFee: row.deliveryFee,
      discountAmount: row.discountAmount,
      total: row.total,
      storeName: row.storeName,
      sellerWhatsappSnapshot: row.sellerWhatsappSnapshot,
      whatsappInitiatedAt: row.whatsappInitiatedAt
        ? String(row.whatsappInitiatedAt)
        : null,
      sellerConfirmedAt: row.sellerConfirmedAt
        ? String(row.sellerConfirmedAt)
        : null,
      rejectedReason: row.rejectedReason,
      createdAt: String(row.createdAt),
      items,
      whatsappLink: buildWhatsAppLink(row.sellerWhatsappSnapshot, message),
      allowedTransitions: SELLER_ORDER_TRANSITIONS[status] ?? [],
    };
  });
}

export async function getCustomerOrderDetail(
  userId: string,
  orderId: string,
): Promise<CustomerOrderDetail | null> {
  const [order] = await sqlClient.unsafe<
    {
      id: string;
      reference: string;
      status: string;
      customerName: string;
      customerPhone: string;
      cityName: string;
      deliveryAddress: string;
      customerNote: string | null;
      subtotal: string;
      deliveryFee: string;
      discountAmount: string;
      total: string;
      createdAt: string;
      userId: string | null;
    }[]
  >(
    `select id, order_reference as reference, status,
            customer_name as "customerName", customer_phone as "customerPhone",
            city_name_snapshot as "cityName",
            delivery_address_snapshot as "deliveryAddress",
            customer_note as "customerNote",
            subtotal::text as subtotal, delivery_fee::text as "deliveryFee",
            discount_amount::text as "discountAmount", total::text as total,
            created_at as "createdAt", user_id as "userId"
     from orders where id = $1 and user_id = $2`,
    [orderId, userId],
  );
  if (!order) return null;

  const sellerOrders = await loadSellerOrdersFor(
    { column: "orderId", value: order.id },
    {
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      cityName: order.cityName,
      deliveryAddress: order.deliveryAddress,
      customerNote: order.customerNote,
    },
  );

  return {
    id: order.id,
    reference: order.reference,
    status: order.status,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    cityName: order.cityName,
    deliveryAddress: order.deliveryAddress,
    customerNote: order.customerNote,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    discountAmount: order.discountAmount,
    total: order.total,
    createdAt: String(order.createdAt),
    userId: order.userId,
    sellerOrders,
  };
}

export type StatusHistoryEntry = {
  id: string;
  oldStatus: string | null;
  newStatus: string;
  reason: string | null;
  createdAt: string;
  scope: "order" | "seller_order";
  reference: string;
};

export async function getOrderStatusHistory(
  orderId: string,
): Promise<StatusHistoryEntry[]> {
  const rows = await sqlClient.unsafe<
    {
      id: string;
      oldStatus: string | null;
      newStatus: string;
      reason: string | null;
      createdAt: string;
      orderId: string | null;
      sellerOrderReference: string | null;
      orderReference: string;
    }[]
  >(
    `select h.id, h.old_status as "oldStatus", h.new_status as "newStatus",
            h.reason, h.created_at as "createdAt",
            h.order_id as "orderId",
            so.order_reference as "sellerOrderReference",
            o.order_reference as "orderReference"
     from order_status_history h
     left join seller_orders so on so.id = h.seller_order_id
     left join orders o on o.id = coalesce(h.order_id, so.order_id)
     where h.order_id = $1
        or h.seller_order_id in (select id from seller_orders where order_id = $1)
     order by h.created_at asc`,
    [orderId],
  );
  return rows.map((row) => ({
    id: row.id,
    oldStatus: row.oldStatus,
    newStatus: row.newStatus,
    reason: row.reason,
    createdAt: String(row.createdAt),
    scope: row.orderId ? "order" : "seller_order",
    reference: row.orderId
      ? row.orderReference
      : (row.sellerOrderReference ?? row.orderReference),
  }));
}

export type SellerOrderListItem = {
  id: string;
  reference: string;
  status: string;
  total: string;
  createdAt: string;
  customerName: string;
  itemCount: number;
};

export async function listSellerOrders(
  sellerId: string,
  options: { page: number; pageSize: number; status?: string; q?: string },
): Promise<{ items: SellerOrderListItem[]; pagination: Pagination }> {
  const conditions = ["so.seller_id = $1"];
  const params: (string | number)[] = [sellerId];
  if (options.status) {
    params.push(options.status);
    conditions.push(`so.status = $${params.length}`);
  }
  if (options.q) {
    params.push(`%${options.q}%`);
    conditions.push(
      `(so.order_reference ilike $${params.length} or o.customer_name ilike $${params.length} or o.customer_phone ilike $${params.length})`,
    );
  }
  const offset = (options.page - 1) * options.pageSize;
  params.push(options.pageSize, offset);
  const limitIndex = params.length - 1;
  const offsetIndex = params.length;

  const rows = await sqlClient.unsafe<
    {
      id: string;
      reference: string;
      status: string;
      total: string;
      createdAt: string;
      customerName: string;
      itemCount: number;
    }[]
  >(
    `select so.id, so.order_reference as reference, so.status,
            so.total::text as total, so.created_at as "createdAt",
            o.customer_name as "customerName",
            (select coalesce(sum(quantity),0)::int from seller_order_items where seller_order_id = so.id) as "itemCount"
     from seller_orders so join orders o on o.id = so.order_id
     where ${conditions.join(" and ")}
     order by so.created_at desc
     limit $${limitIndex} offset $${offsetIndex}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const countRows = await sqlClient.unsafe<{ count: string }[]>(
    `select count(*)::text as count from seller_orders so join orders o on o.id = so.order_id where ${conditions.join(" and ")}`,
    countParams,
  );

  return {
    items: rows.map((row) => ({
      id: row.id,
      reference: row.reference,
      status: row.status,
      total: row.total,
      createdAt: String(row.createdAt),
      customerName: row.customerName,
      itemCount: row.itemCount,
    })),
    pagination: buildPagination(
      options.page,
      options.pageSize,
      Number(countRows[0]?.count ?? 0),
    ),
  };
}

export type SellerOrderDetail = {
  id: string;
  reference: string;
  status: string;
  subtotal: string;
  deliveryFee: string;
  discountAmount: string;
  total: string;
  storeName: string;
  sellerWhatsappSnapshot: string;
  sellerConfirmedAt: string | null;
  rejectedReason: string | null;
  createdAt: string;
  parent: {
    id: string;
    reference: string;
    customerName: string;
    customerPhone: string;
    cityName: string;
    deliveryAddress: string;
    customerNote: string | null;
  };
  items: OrderItemView[];
  allowedTransitions: SellerOrderStatus[];
};

export async function getSellerOrderDetail(
  sellerId: string,
  sellerOrderId: string,
): Promise<SellerOrderDetail | null> {
  const [row] = await sqlClient.unsafe<
    {
      id: string;
      reference: string;
      status: string;
      subtotal: string;
      deliveryFee: string;
      discountAmount: string;
      total: string;
      storeName: string;
      sellerWhatsappSnapshot: string;
      sellerConfirmedAt: string | null;
      rejectedReason: string | null;
      createdAt: string;
      parentId: string;
      parentReference: string;
      customerName: string;
      customerPhone: string;
      cityName: string;
      deliveryAddress: string;
      customerNote: string | null;
    }[]
  >(
    `select so.id, so.order_reference as reference, so.status,
            so.subtotal::text as subtotal, so.delivery_fee::text as "deliveryFee",
            so.discount_amount::text as "discountAmount", so.total::text as total,
            s.store_name as "storeName",
            so.seller_whatsapp_snapshot as "sellerWhatsappSnapshot",
            so.seller_confirmed_at as "sellerConfirmedAt",
            so.rejected_reason as "rejectedReason",
            so.created_at as "createdAt",
            o.id as "parentId", o.order_reference as "parentReference",
            o.customer_name as "customerName", o.customer_phone as "customerPhone",
            o.city_name_snapshot as "cityName",
            o.delivery_address_snapshot as "deliveryAddress",
            o.customer_note as "customerNote"
     from seller_orders so
     join sellers s on s.id = so.seller_id
     join orders o on o.id = so.order_id
     where so.id = $1 and so.seller_id = $2`,
    [sellerOrderId, sellerId],
  );
  if (!row) return null;

  const itemRows = await sqlClient.unsafe<
    {
      id: string;
      productName: string;
      sku: string | null;
      attributes: Record<string, unknown>;
      quantity: number;
      unitPrice: string;
      subtotal: string;
      productId: string | null;
      variantId: string | null;
    }[]
  >(
    `select id, product_name_snapshot as "productName", sku_snapshot as sku,
            variant_attributes_snapshot as attributes, quantity,
            unit_price::text as "unitPrice", subtotal::text as subtotal,
            product_id as "productId", variant_id as "variantId"
     from seller_order_items where seller_order_id = $1 order by created_at asc`,
    [sellerOrderId],
  );

  const status = row.status as SellerOrderStatus;
  return {
    id: row.id,
    reference: row.reference,
    status: row.status,
    subtotal: row.subtotal,
    deliveryFee: row.deliveryFee,
    discountAmount: row.discountAmount,
    total: row.total,
    storeName: row.storeName,
    sellerWhatsappSnapshot: row.sellerWhatsappSnapshot,
    sellerConfirmedAt: row.sellerConfirmedAt
      ? String(row.sellerConfirmedAt)
      : null,
    rejectedReason: row.rejectedReason,
    createdAt: String(row.createdAt),
    parent: {
      id: row.parentId,
      reference: row.parentReference,
      customerName: row.customerName,
      customerPhone: row.customerPhone,
      cityName: row.cityName,
      deliveryAddress: row.deliveryAddress,
      customerNote: row.customerNote,
    },
    items: itemRows.map((item) => ({
      ...item,
      orderItemId: item.id,
      attributes: item.attributes ?? {},
    })),
    allowedTransitions: SELLER_ORDER_TRANSITIONS[status] ?? [],
  };
}
