"use server";

import { fetcher } from "@/utlis/fetcher";

export interface PaddleSubscription {
  id: string;
  unique_id?: string;
  paddle_number?: string;
  user_id: string;
  price_paddle: string;
  active: boolean;
  created_by: string;
  type: "normal" | "premium" | "vip";
  status: string;
  remaining_uses: number | null;
  reserved_uses: number;
  expires_at: string | null;
  allowed_auction_type: string | null;
  is_available: boolean;
  purchase?: {
    id: string;
    amount: string;
    currency: string;
    refunded_at: string | null;
    created_at: string;
  };
  reservations?: Array<{
    id: string;
    status: "reserved" | "won" | "lost";
    winning_bid_id: string | null;
    finalized_at: string | null;
    created_at: string;
  }>;
  created_at: string;
}

interface PaddleSubscriptionsResponse {
  success: boolean;
  message: string;
  data: PaddleSubscription[];
}

/**
 * Get user's paddle subscriptions for a specific group auction
 * Returns all paddles (active and inactive) for the user in this yearly auction session
 * @param groupAuctionId - The group auction ID
 * @param auctionType - Optional: "annual" for yearly auctions
 */
export async function getUserPaddlesForGroupAuction(
  groupAuctionId: string,
  auctionType?: "annual" | string
): Promise<PaddleSubscription[]> {
  try {
    const query = auctionType ? `?auction_type=${encodeURIComponent(auctionType)}` : "";
    const res = await fetcher<PaddleSubscriptionsResponse>(
      `/user/dashboard/paddle-subscriptions/group-auction/${groupAuctionId}${query}`,
      {
        method: "GET",
        cache: "no-store",
      }
    );
    return res.data || [];
  } catch (error: any) {
    console.error("Failed to fetch user paddles:", error);
    return [];
  }
}

/**
 * Check if user has any available (unused) paddle for the group auction
 */
export async function hasAvailablePaddle(
  groupAuctionId: string
): Promise<boolean> {
  const paddles = await getUserPaddlesForGroupAuction(groupAuctionId);
  return paddles.some(paddle => paddle.is_available && paddle.active);
}


