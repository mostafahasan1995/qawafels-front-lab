/**
 * Camels: backend `date_of_birth` is optional/nullable — never send `""` in JSON;
 * use `null` to clear.
 */
export function normalizeNullableDateOfBirth(
  value: string | null | undefined,
): string | null {
  if (value == null) return null;
  const s = String(value).trim();
  return s === "" ? null : s;
}
