/**
 * Parse Laravel/API monetary values returned as formatted strings, numbers, or null.
 * Do not pass formatted strings directly to Number() — commas yield NaN.
 */

/** Arabic-Indic (٠–٩) and Eastern Arabic (۰–۹) → Latin 0–9 */
function digitsToLatin(str: string): string {
  return str.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => {
    const code = d.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
    return d;
  });
}

/**
 * Parse a single API money field. Returns `undefined` for null/empty/invalid
 * (caller can apply fallback). Handles "70.00", "1,000.00", whitespace, Arabic digits.
 */
export function parseMoneyValue(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  const raw = String(value).trim();
  if (!raw) return undefined;

  let s = digitsToLatin(raw);
  // Remove spaces (including narrow no-break space)
  s = s.replace(/[\s\u00A0\u202F]/g, "");
  // Thousands: ASCII comma, Arabic comma ٬ (U+066C)
  s = s.replace(/[,\u066C]/g, "");
  // Keep optional leading minus and one decimal point
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Coerce API money to a finite number for calculations/comparisons.
 */
export function toMoneyNumber(value: unknown, fallback = 0): number {
  const p = parseMoneyValue(value);
  return p !== undefined ? p : fallback;
}
