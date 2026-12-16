export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? "MAD";

export function toCents(value: string | number): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 100);
}

export function fromCents(cents: number): string {
  return (Math.round(cents) / 100).toFixed(2);
}

export function formatMoney(
  value: string | number,
  currency: string = CURRENCY,
): string {
  const numeric = typeof value === "number" ? value : Number(value);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return `${safe.toFixed(2)} ${currency}`;
}
