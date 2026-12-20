/**
 * Semantic outcome when a yearly auction group closes (REST or `auction_group:closed` socket).
 * Used for row badges, winner column, and offer CTAs — not for display strings (use i18n).
 */
export type YearlyCloseOutcome = "sold" | "withdrawn" | "unsold" | "skipped";

function normalizeToken(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");
}

/**
 * Classify close outcome from a socket or API-shaped payload.
 * Order: explicit skipped → reason/skip tokens → withdrawn → unsold → sold heuristics → unsold fallback.
 */
export function extractCloseOutcomeFromPayload(
  payload: Record<string, unknown>,
  opts: {
    winnerId?: string | null;
    winnerName?: string | null;
    finalPrice?: number;
  },
): YearlyCloseOutcome {
  const pl = payload as Record<string, unknown>;

  const explicitGroupStatus = normalizeToken(
    pl.auction_group_status ??
      pl.auctionGroupStatus ??
      pl.group_status ??
      pl.auction_group_state ??
      "",
  );
  if (explicitGroupStatus === "skipped") {
    return "skipped";
  }

  const topStatus = normalizeToken(pl.status ?? "");
  if (topStatus === "skipped") {
    return "skipped";
  }

  const reason = normalizeToken(
    pl.reason ??
      pl.close_reason ??
      pl.closeReason ??
      pl.closure_reason ??
      "",
  );

  if (
    reason === "skipped" ||
    reason === "skip" ||
    reason.includes("skipped")
  ) {
    return "skipped";
  }

  if (reason === "withdraw" || reason === "withdrawn") {
    return "withdrawn";
  }

  if (
    reason === "unsold" ||
    reason === "not_sold" ||
    reason === "owner_close_below_reserve"
  ) {
    return "unsold";
  }

  if (reason === "admin_sold_immediate") {
    return "sold";
  }

  if (
    reason === "reached_price" ||
    reason === "market" ||
    reason === "reserve_timeout"
  ) {
    return "sold";
  }

  const finalRaw =
    opts.finalPrice ??
    (typeof pl.final_price === "number"
      ? pl.final_price
      : typeof pl.finalPrice === "number"
        ? pl.finalPrice
        : pl.final_price ?? pl.finalPrice);
  const final = Number(finalRaw ?? 0);
  const winnerId =
    opts.winnerId ??
    (pl.winner_id as string | null | undefined) ??
    (pl.winnerId as string | null | undefined) ??
    null;
  const winnerName =
    opts.winnerName ??
    (pl.winner_name as string | null | undefined) ??
    (pl.winnerName as string | null | undefined) ??
    null;

  const hasWinner =
    Boolean(winnerId && String(winnerId).trim()) ||
    Boolean(winnerName && String(winnerName).trim());
  const hasPositiveFinal = Number.isFinite(final) && final > 0;

  if (reason === "time" && (hasWinner || hasPositiveFinal)) {
    return "sold";
  }

  if (hasWinner || hasPositiveFinal) {
    return "sold";
  }

  return "unsold";
}

/** @deprecated Prefer extractCloseOutcomeFromPayload + i18n for labels */
export type YearlyClosedRowStatus = "مباع" | "منسحب" | "غير مباع" | "تم التخطي";

export function outcomeToLegacyArabicRowStatus(
  outcome: YearlyCloseOutcome,
): YearlyClosedRowStatus {
  switch (outcome) {
    case "sold":
      return "مباع";
    case "withdrawn":
      return "منسحب";
    case "skipped":
      return "تم التخطي";
    default:
      return "غير مباع";
  }
}

/**
 * @deprecated Use extractCloseOutcomeFromPayload instead.
 */
export function classifyYearlyAuctionClosedRowStatus(
  reasonRaw: string | undefined | null,
  opts: {
    winnerId?: string | null;
    winnerName?: string | null;
    finalPrice?: number;
  },
): YearlyClosedRowStatus {
  return outcomeToLegacyArabicRowStatus(
    extractCloseOutcomeFromPayload({ reason: reasonRaw ?? "" }, opts),
  );
}
