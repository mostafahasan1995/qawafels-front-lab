/**
 * Normalize pause flags/reasons from yearly auction_group socket or REST payloads.
 * Supports camelCase / snake_case and status === "paused".
 */
export function extractYearlyPauseFromPayload(source: unknown): {
  paused: boolean;
  pauseReason: string | null;
} {
  if (!source || typeof source !== "object") {
    return { paused: false, pauseReason: null };
  }
  const s = source as Record<string, unknown>;
  const statusStr = String(s.status ?? "").toLowerCase();
  const paused =
    s.isPaused === true ||
    s.paused === true ||
    statusStr === "paused";
  if (!paused) {
    return { paused: false, pauseReason: null };
  }
  const raw =
    s.pauseReason ??
    s.pause_reason ??
    s.pauseMessage ??
    s.pause_message;
  const pauseReason =
    raw != null && String(raw).trim() ? String(raw).trim() : null;
  return { paused: true, pauseReason };
}

/** Merge snapshot + root payload: first source that indicates pause wins. */
export function mergeYearlyPauseFromSources(
  ...sources: unknown[]
): { paused: boolean; pauseReason: string | null } {
  for (const src of sources) {
    const x = extractYearlyPauseFromPayload(src);
    if (x.paused) {
      return { paused: true, pauseReason: x.pauseReason };
    }
  }
  return { paused: false, pauseReason: null };
}
