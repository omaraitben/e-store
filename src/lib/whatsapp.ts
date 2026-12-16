import { formatMoney } from "@/lib/money";
import type { Order } from "@/lib/types";

export function buildWhatsAppLink(phoneNumber: string, message: string): string {
  const digits = phoneNumber.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildOrderMessage(order: Order): string {
  const lines = [
    `Hello, I would like to confirm my order ${order.id.slice(0, 8)}.`,
    "",
    "Products:",
    ...order.items.map(
      (i) => `- ${i.name} x${i.quantity} — ${formatMoney(i.lineTotal)}`,
    ),
    "",
    `Subtotal: ${formatMoney(order.subtotal)}`,
    `Delivery: ${formatMoney(order.deliveryFee)}`,
    `Total: ${formatMoney(order.total)}`,
    "",
    "Customer:",
    `Name: ${order.customerName}`,
    `Phone: ${order.phone}`,
    `City: ${order.city}`,
    `Address: ${order.address}`,
  ];
  if (order.notes) lines.push("", `Note: ${order.notes}`);
  return lines.join("\n");
}
