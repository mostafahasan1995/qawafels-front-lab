/** Normalize contact phones without changing any authentication channel. */
export function normalizeContactPhone(
  input: string,
  callingCode: string,
): string {
  let value = input
    .trim()
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[\s()\-]/g, "");
  const dial = callingCode.replace(/^\+/, "");
  if (!/^\d+$/.test(dial)) return "";
  if (value.startsWith("00")) value = `+${value.slice(2)}`;
  if (value.startsWith("+")) {
    if (!value.startsWith(`+${dial}`)) return "";
    value = value.slice(dial.length + 1);
  }
  value = value.replace(/^0+/, "");
  const normalized = `+${dial}${value}`;
  return /^\d{5,12}$/.test(value) && /^\+[1-9]\d{7,14}$/.test(normalized)
    ? normalized
    : "";
}
