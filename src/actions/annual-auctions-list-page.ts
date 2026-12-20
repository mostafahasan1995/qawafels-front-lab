"use server";

import { getGroupAuctions, type GetGroupAuctionsParams } from "@/actions/group-auctions";
import type { GroupAuctionsPagination } from "@/types/groupAuctionsList";
import { mapGroupAuctionsToAnnualListCards } from "@/lib/annualAuctionsList/mapGroupAuctionsToClientCards";
import type { AnnualAuctionCard } from "@/components/annaulMazad/AnnualAuctionCardItem";
import { getLocale } from "next-intl/server";

export type FetchAnnualAuctionsListPageResult =
  | {
      ok: true;
      cards: AnnualAuctionCard[];
      pagination: GroupAuctionsPagination;
    }
  | {
      ok: false;
      cards: AnnualAuctionCard[];
      pagination: null;
    };

export async function fetchAnnualAuctionsListPage(
  params: GetGroupAuctionsParams,
): Promise<FetchAnnualAuctionsListPageResult> {
  try {
    const result = await getGroupAuctions(params);
    const locale = await getLocale();
    const cards = await mapGroupAuctionsToAnnualListCards(
      result.items,
      locale,
    );
    return {
      ok: true,
      cards,
      pagination: result.pagination,
    };
  } catch (e) {
    console.error("fetchAnnualAuctionsListPage", e);
    return { ok: false, cards: [], pagination: null };
  }
}
