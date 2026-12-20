"use client";

import type { AuctionItem } from "../types";

export type AuctionResultKind = "sold" | "withdrawn" | "unsold";

export const normalizeAuctionResultValue = (value: unknown): string =>
  String(value ?? "")
    .trim()
    .toLowerCase();

export const firstNonEmptyText = (...values: unknown[]): string | null => {
  for (const value of values) {
    const text = String(value ?? "").trim();
    if (text) return text;
  }

  return null;
};

export const firstPositiveNumber = (...values: unknown[]): number | null => {
  for (const value of values) {
    const num = typeof value === "number" ? value : Number(value);
    if (Number.isFinite(num) && num > 0) return num;
  }

  return null;
};

export const formatAuctionResultDate = (raw: unknown): string | null => {
  const value = String(raw ?? "").trim();
  if (!value) return null;

  const dayMonthYear = value.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dayMonthYear) {
    return `${dayMonthYear[1]}-${dayMonthYear[2]}-${dayMonthYear[3]}`;
  }

  const normalized = value.replace(
    /^(\d{4})[:/-](\d{2})[:/-](\d{2})/,
    "$1-$2-$3",
  );

  const isoPrefix = normalized.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T].*)?$/);
  if (isoPrefix) {
    return `${isoPrefix[3]}-${isoPrefix[2]}-${isoPrefix[1]}`;
  }

  if (/^\d+$/.test(normalized)) {
    const numeric = Number(normalized);
    if (Number.isFinite(numeric)) {
      const ms = normalized.length <= 10 ? numeric * 1000 : numeric;
      const date = new Date(ms);
      if (!Number.isNaN(date.getTime())) {
        return new Intl.DateTimeFormat("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
          .format(date)
          .replace(/\//g, "-");
      }
    }
  }

  const parsed = new Date(
    normalized.includes("T") ? normalized : normalized.replace(" ", "T"),
  );
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(parsed)
    .replace(/\//g, "-");
};

export const getAuctionWinnerName = (
  item: AuctionItem,
  highestBidder?: { id: string; name: string } | null,
): string | null =>
  firstNonEmptyText(
    item?.winner_user?.name,
    item?.winner_name,
    item?.winner?.name,
    item?.highest_bidder_name,
    item?.highest_bidder?.name,
    item?.last_bid?.user?.name,
    highestBidder?.name,
    (item as { buyer_name?: string | null })?.buyer_name,
    (item as { buyer?: { name?: string | null } | null })?.buyer?.name,
  );

export const getAuctionWinnerPaddle = (item: AuctionItem): string | null => {
  const uniqueId = firstNonEmptyText(
    item?.winner_paddle_unique_id,
    item?.winner_paddle_uniqueId,
    item?.winner?.paddle_unique_id,
    item?.winner?.paddleUniqueId,
    item?.highest_bidder_paddle_unique_id,
    item?.highest_bidder_paddle_uniqueId,
    item?.highest_bidder?.paddle_unique_id,
    item?.highest_bidder?.paddleUniqueId,
  );
  if (uniqueId) return uniqueId;

  const paddleNumber = firstNonEmptyText(
    item?.winner_paddle_number,
    item?.winner?.paddle_number,
    item?.winner?.paddleNumber,
    item?.highest_bidder_paddle_number,
    item?.highest_bidder?.paddle_number,
    item?.highest_bidder?.paddleNumber,
  );

  return paddleNumber ? `#${paddleNumber}` : null;
};

export const getAuctionOfferDeadline = (item: AuctionItem): string | null =>
  firstNonEmptyText(
    item?.purchase_offer_deadline,
    item?.purchase_offer_deadline_at,
    item?.offer_deadline,
    item?.offer_end_date,
    item?.offer_end_at,
    item?.can_send_offer_until,
    item?.offers_end_at,
  );

export const resolveAuctionResultKind = ({
  item,
  auctionStatus,
  closeReason,
  buyerName,
}: {
  item: AuctionItem;
  auctionStatus?: string | null;
  closeReason?: string | null;
  buyerName?: string | null;
}): AuctionResultKind | null => {
  const state = normalizeAuctionResultValue(auctionStatus || item?.auction_state);
  // Active / upcoming auctions have no result yet
  if (state === "active" || state === "upcoming") return null;
  const status = normalizeAuctionResultValue(item?.status);
  const reason = normalizeAuctionResultValue(
    closeReason || item?.close_reason || item?.reason,
  );

  const isReviewOnlyStatus = ["pending", "accepted", "rejected"].includes(
    status,
  );

  if (
    status === "withdrawn" ||
    status === "pulled" ||
    state === "withdrawn" ||
    reason.includes("withdraw")
  ) {
    return "withdrawn";
  }

  if (
    status === "sold" ||
    status === "completed" ||
    reason.includes("reached_price") ||
    (buyerName &&
      (state === "closed" ||
        state === "ended" ||
        status === "closed" ||
        status === "ended" ||
        reason.includes("reserve_timeout")))
  ) {
    return "sold";
  }

  if (
    status === "unsold" ||
    status === "cancelled" ||
    status === "canceled" ||
    (!buyerName && reason.includes("reserve_timeout")) ||
    reason.includes("below_reserve") ||
    reason.includes("unsold")
  ) {
    return "unsold";
  }

  if (isReviewOnlyStatus) {
    return null;
  }

  if (
    state === "closed" ||
    state === "ended" ||
    status === "closed" ||
    status === "ended"
  ) {
    return buyerName ? "sold" : "unsold";
  }

  return null;
};
