import type { GroupAuction } from "@/actions/group-auctions";

/**
 * Maps an already-loaded group-auction show payload into the paddle modal's optional
 * prefetched terms, so we skip a duplicate GET when `auction_terms` was present on the resource.
 */
export function getPrefetchedGroupAuctionTerms(
  groupAuction: GroupAuction | null | undefined,
): string | null | undefined {
  if (groupAuction == null) return undefined;
  if (!Object.prototype.hasOwnProperty.call(groupAuction, "auction_terms")) {
    return undefined;
  }
  const v = groupAuction.auction_terms;
  if (v == null) return null;
  const trimmed = String(v).trim();
  return trimmed ? String(v) : null;
}
