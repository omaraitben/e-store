import { formatMoney } from "@/lib/money";

type WhatsAppOrderItem = {
  productName: string;
  attributes: Record<string, unknown>;
  quantity: number;
  lineTotal: string;
};

type WhatsAppOrderInput = {
  sellerOrderReference: string;
  storeName: string;
  items: WhatsAppOrderItem[];
  subtotal: string;
  deliveryFee: string;
  total: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  cityName: string;
  customerNote?: string | null;
};

function describeAttributes(attributes: Record<string, unknown>): string {
  const entries = Object.entries(attributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
  if (entries.length === 0) return "";
  return ` (${entries.map(([key, value]) => `${key}: ${String(value)}`).join(", ")})`;
}

export function buildSellerOrderMessage(input: WhatsAppOrderInput): string {
  const lines: string[] = [
    `Hello ${input.storeName}, I would like to confirm my order.`,
    "",
    `Order Reference: ${input.sellerOrderReference}`,
    "",
    "Products:",
  ];

  for (const item of input.items) {
    lines.push(
      `- ${item.productName}${describeAttributes(item.attributes)}, Quantity: ${item.quantity} — ${formatMoney(item.lineTotal)}`,
    );
  }

  lines.push(
    "",
    `Subtotal: ${formatMoney(input.subtotal)}`,
    `Delivery: ${formatMoney(input.deliveryFee)}`,
    `Total: ${formatMoney(input.total)}`,
    "",
    "Customer:",
    `Name: ${input.customerName}`,
    `Phone: ${input.customerPhone}`,
    `City: ${input.cityName}`,
    `Address: ${input.deliveryAddress}`,
  );

  if (input.customerNote) {
    lines.push(`Note: ${input.customerNote}`);
  }

  lines.push("", "This order still needs to be confirmed in the store dashboard.");
  return lines.join("\n");
}

export function buildWhatsAppLink(
  phoneNumber: string,
  message: string,
): string {
  const digits = phoneNumber.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function isValidWhatsAppNumber(value: string): boolean {
  return /^\+?[1-9]\d{7,14}$/.test(value.replace(/[\s-]/g, ""));
}

export function normalizeWhatsAppNumber(value: string): string {
  const cleaned = value.replace(/[\s-]/g, "");
  return cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
}
