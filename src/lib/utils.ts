import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normalize paddle display to "A-5" or "U-5" format.
 * Removes duplicate prefix (A-A-5 → A-5) and leading zeros (A-0005 → A-5).
 *
 * The prefix records who created the paddle (A = admin, U = user) and cannot be
 * derived from the number alone, so an unprefixed value is rendered as the bare
 * number. Defaulting to "A" mislabelled every user-bought paddle as an admin one.
 */
export function formatPaddleDisplay(
  raw: string | number | null | undefined
): string {
  if (raw == null || raw === "") return "";
  const s = String(raw).trim();
  if (!s) return "";
  const prefixMatch = s.match(/^([AUau])/);
  const prefix = prefixMatch ? prefixMatch[1].toUpperCase() : "";
  const numMatch = s.match(/(\d+)(?:\D|$)/);
  if (numMatch) {
    const num = parseInt(numMatch[1], 10);
    return prefix ? `${prefix}-${num}` : String(num);
  }
  return s;
}
