export function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function formBool(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

export function formNumber(formData: FormData, key: string): number {
  const value = Number(formString(formData, key));
  return Number.isFinite(value) ? value : 0;
}

export function formStrings(formData: FormData, key: string): string[] {
  return formData
    .getAll(key)
    .filter((value): value is string => typeof value === "string");
}

export function firstError(
  issues: { path: (string | number | symbol)[]; message: string }[],
): string {
  if (issues.length === 0) return "Please check the form and try again.";
  return issues[0].message;
}
