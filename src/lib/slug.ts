export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export function randomSuffix(length = 6): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

export function buildOrderReference(prefix = "ORD"): string {
  const stamp = Date.now().toString(36).toUpperCase();
  return `${prefix}-${stamp}-${randomSuffix(4).toUpperCase()}`;
}

export function uniqueSlug(base: string): string {
  return `${slugify(base) || "item"}-${randomSuffix(5)}`;
}
