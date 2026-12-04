export const SELLER_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type SellerOrderStatus = (typeof SELLER_ORDER_STATUSES)[number];

export const MAIN_ORDER_STATUSES = [
  "pending",
  "partially_confirmed",
  "confirmed",
  "partially_rejected",
  "processing",
  "partially_shipped",
  "shipped",
  "completed",
  "cancelled",
] as const;

export type MainOrderStatus = (typeof MAIN_ORDER_STATUSES)[number];

export const SELLER_ORDER_TRANSITIONS: Record<
  SellerOrderStatus,
  SellerOrderStatus[]
> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  rejected: [],
  cancelled: [],
};

export const CUSTOMER_CANCELLABLE_STATUSES: SellerOrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
];

export function canTransitionSellerOrder(
  from: SellerOrderStatus,
  to: SellerOrderStatus,
): boolean {
  return SELLER_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isActiveSellerOrderStatus(status: SellerOrderStatus): boolean {
  return ["pending", "confirmed", "processing", "shipped"].includes(status);
}

/**
 * Derives the parent order status from its seller orders.
 * Revenue/analytics should still use seller orders, never the parent order.
 */
export function aggregateOrderStatus(
  statuses: SellerOrderStatus[],
): MainOrderStatus {
  if (statuses.length === 0) return "pending";

  const count = (status: SellerOrderStatus) =>
    statuses.filter((value) => value === status).length;

  const total = statuses.length;
  const delivered = count("delivered");
  const shipped = count("shipped");
  const processing = count("processing");
  const confirmed = count("confirmed");
  const pending = count("pending");
  const rejected = count("rejected");
  const cancelled = count("cancelled");

  const closed = rejected + cancelled;

  if (delivered === total) return "completed";
  if (closed === total) return "cancelled";

  if (shipped + delivered === total) {
    return delivered > 0 ? "partially_shipped" : "shipped";
  }

  if (processing + shipped + delivered === total) return "processing";

  if (confirmed + processing + shipped + delivered === total) {
    return closed > 0 ? "partially_rejected" : "confirmed";
  }

  if (pending === total) return "pending";

  if (confirmed + processing + shipped + delivered > 0) {
    return closed > 0 ? "partially_rejected" : "partially_confirmed";
  }

  return "pending";
}

export const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  partially_confirmed: "Partially confirmed",
  confirmed: "Confirmed",
  partially_rejected: "Partially rejected",
  processing: "Processing",
  partially_shipped: "Partially shipped",
  shipped: "Shipped",
  delivered: "Delivered",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export function statusTone(status: string): string {
  switch (status) {
    case "delivered":
    case "completed":
    case "confirmed":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "shipped":
    case "processing":
      return "bg-sky-50 text-sky-700 ring-sky-200";
    case "rejected":
    case "cancelled":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    case "pending":
    case "partially_confirmed":
    case "partially_rejected":
    case "partially_shipped":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}
