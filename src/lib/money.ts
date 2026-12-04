import { env } from "@/lib/env";

export function toCents(value: string | number): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 100);
}

export function fromCents(cents: number): string {
  return (Math.round(cents) / 100).toFixed(2);
}

export function addMoney(a: string | number, b: string | number): string {
  return fromCents(toCents(a) + toCents(b));
}

export function subtractMoney(a: string | number, b: string | number): string {
  return fromCents(Math.max(0, toCents(a) - toCents(b)));
}

export function multiplyMoney(value: string | number, quantity: number): string {
  return fromCents(toCents(value) * quantity);
}

export function minMoney(a: string | number, b: string | number): string {
  return toCents(a) <= toCents(b) ? fromCents(toCents(a)) : fromCents(toCents(b));
}

export function formatMoney(
  value: string | number,
  currency = env.CURRENCY,
): string {
  const numeric = typeof value === "number" ? value : Number(value);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return `${safe.toFixed(2)} ${currency}`;
}

export function calculateDiscount(
  subtotal: string | number,
  discountType: "percentage" | "fixed",
  amount: string | number,
  maxDiscount?: string | number | null,
): string {
  const subtotalCents = toCents(subtotal);
  let discountCents =
    discountType === "percentage"
      ? Math.round((subtotalCents * toCents(amount)) / 10000)
      : toCents(amount);

  if (maxDiscount !== null && maxDiscount !== undefined) {
    discountCents = Math.min(discountCents, toCents(maxDiscount));
  }
  discountCents = Math.min(discountCents, subtotalCents);
  return fromCents(Math.max(0, discountCents));
}
