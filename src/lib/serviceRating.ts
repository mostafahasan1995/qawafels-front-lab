/** Backend returns aggregate `rating` as string; normalize for UI (0–5). */
export function parseServiceRating(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  let s = typeof raw === "string" ? raw.trim() : String(raw);
  if (!s) return null;
  if (s.includes(",") && !s.includes(".")) s = s.replace(",", ".");
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return Math.min(5, Math.max(0, n));
}

/** Short label e.g. "4.5" for badges; null if no valid rating. */
export function formatRatingLabel(raw: unknown): string | null {
  const n = parseServiceRating(raw);
  if (n == null) return null;
  const t = n.toFixed(1);
  return t.endsWith(".0") ? String(Math.round(n)) : t;
}

export function formatRatingWithMax(raw: unknown): string | null {
  const label = formatRatingLabel(raw);
  if (label == null) return null;
  return `${label} / 5`;
}
