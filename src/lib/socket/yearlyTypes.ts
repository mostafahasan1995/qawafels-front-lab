export interface AuctionGroupStatePayload {
  groupAuctionId: string;
  auctionGroupId: string;
  status: "active" | "closed" | "upcoming" | "paused" | "skipped";
  /** When true while status is still "active", bidding is blocked until resume */
  paused?: boolean;
  pauseReason?: string | null;
  pause_reason?: string | null;
  currentPrice: number;
  startingPrice: number;
  marketEntryPrice: number | null;
  closeAtMs: number | null; // Rolling timer for live auctions
  endTimeMs: number | null; // Electronic timer
  highestBidder: { id: string; name: string; paddleNumber?: number; paddleUniqueId?: string } | null;
  reserveTriggered: boolean;
  /** Full bid list from live Redis snapshot; may be omitted on the wire — normalized in `useYearlyAuctionSocket`. */
  bids: Array<{
    amount: number;
    userId: string;
    bidderName: string;
    timestamp: string;
    paddleNumber?: number;
    paddleUniqueId?: string;
  }>;
  label?: string; // e.g. "مزاد1" … "مزاد3"
  // Pre-market timer fields
  timer?: number | null; // duration in minutes (from group_auctions.timer)
  timerEndMs?: number | null; // absolute timestamp for countdown
  timerRemaining?: string | null; // MM:SS formatted remaining time
}

export interface AuctionGroupStartedPayload {
  groupAuctionId: string;
  auctionGroupId: string;
  startingPrice?: number; // May be in snapshot instead
  marketEntryPrice?: number | null; // May be in snapshot instead
  label?: string;
  // Backend may send full snapshot instead of individual fields
  snapshot?: {
    auctionGroupId: string;
    groupAuctionId: string;
    status: "active" | "closed" | "upcoming" | "paused" | "skipped";
    currentPrice: number;
    startingPrice?: number;
    marketEntryPrice: number | null;
    closeAtMs: number | null;
    highestBidder: { id: string; name: string; paddleNumber?: number; paddleUniqueId?: string } | null;
    reserveTriggered: boolean;
    bids: Array<{
      amount: number;
      userId: string;
      bidderName: string;
      timestamp: string;
      paddleNumber?: number;
      paddleUniqueId?: string;
    }>;
    label?: string;
    // Pre-market timer fields
    timer?: number | null;
    timerEndMs?: number | null;
    timerRemaining?: string | null;
    paused?: boolean;
    pauseReason?: string | null;
    pause_reason?: string | null;
  };
}

export interface AuctionGroupBidCreatedPayload {
  auctionGroupId: string;
  amount: number;
  bidder: { id: string; name: string; paddleNumber?: number; paddleUniqueId?: string };
  timestamp: string;
  closeAtMs?: number | null;
  endTimeMs?: number | null;
  nextMinBid?: number;
}

export interface AuctionGroupReserveTriggeredPayload {
  auctionGroupId: string;
  closeAtMs: number;
  label?: string;
}

export interface AuctionGroupClosedPayload {
  auctionGroupId: string;
  /** May be camelCase from some gateways / older servers */
  auction_group_id?: string;
  finalPrice: number;
  final_price?: number;
  winnerId: string | null;
  winner_id?: string | null;
  winnerName: string | null;
  winner_name?: string | null;
  winnerUser?: { id?: string; name?: string } | null;
  winner_user?: { id?: string; name?: string } | null;
  winner?: { id?: string; name?: string } | null;
  highestBidder?: { id?: string; name?: string } | null;
  highest_bidder?: { id?: string; name?: string } | null;
  winnerPaddleUniqueId?: string | null;
  winner_paddle_unique_id?: string | null;
  winnerPaddleNumber?: number | null;
  winner_paddle_number?: number | null;
  winningBidId: string | null;
  /** Includes admin immediate sold and other server-defined close causes */
  reason:
    | "time"
    | "withdraw"
    | "withdrawn"
    | "market"
    | "reached_price"
    | "reserve_timeout"
    | "admin_sold_immediate"
    | "unsold"
    | "skipped"
    | string;
  /** Explicit group outcome (preferred over inferring from reason) */
  auction_group_status?: string | null;
  auctionGroupStatus?: string | null;
  group_status?: string | null;
  close_reason?: string | null;
  closeReason?: string | null;
  status?: string | null;
  nextAuctionGroupId: string | null; // Key for auto-advance
  next_auction_group_id?: string | null;
}

export interface BidRejectedPayload {
  reason: string;
  message?: string;
}

export interface PaddleDeactivatedPayload {
  paddle_subscription_id: string;
  reason: "premium_use_times_exceeded" | string;
  won_count: number;
  premium_use_times: number;
  message: string;
}

export interface AdminAnnouncementPayload {
  groupAuctionId: string;
  message: string;
  title: string | null;
  level: "info" | "warning" | "danger";
  timestamp: string; // ISO
  fromAdminId: string;
}

export interface AuctionGroupPausedPayload {
  auctionGroupId: string;
  groupAuctionId: string;
  reason?: string | null;
  pauseReason?: string | null;
  pause_reason?: string | null;
}

export interface AuctionGroupResumedPayload {
  auctionGroupId: string;
  groupAuctionId: string;
}

export interface YearlyServerToClientEvents {
  "auction_group:started": (payload: AuctionGroupStartedPayload) => void;
  "auction_group:state": (payload: AuctionGroupStatePayload) => void;
  "auction_group:paused": (payload: AuctionGroupPausedPayload) => void;
  "auction_group:resumed": (payload: AuctionGroupResumedPayload) => void;
  "bid:created": (payload: AuctionGroupBidCreatedPayload) => void;
  "auction_group:reserveTriggered": (payload: AuctionGroupReserveTriggeredPayload) => void;
  "auction_group:closed": (payload: AuctionGroupClosedPayload) => void;
  "bid:rejected": (payload: BidRejectedPayload) => void;
  "paddle:deactivated": (payload: PaddleDeactivatedPayload) => void;
  "group_auction:announcement": (payload: AdminAnnouncementPayload) => void;
  error: (payload: { code: string; message: string }) => void;
}

export interface YearlyClientToServerEvents {
  // Group-level room subscription (to receive auction_group:started events)
  "group_auction:join": (payload: { groupAuctionId: string }) => void;
  "group_auction:leave": (payload: { groupAuctionId: string }) => void;
  
  // Auction-group-level room subscription (for specific auction updates)
  "auction_group:join": (payload: { auctionGroupId: string }) => void;
  "auction_group:leave": (payload: { auctionGroupId: string }) => void;
  
  // Bidding
  "bid:place": (payload: { auctionGroupId: string; amount: number }) => void;
  
  // Owner controls
  "auction_group:enterMarket": (payload: { auctionGroupId: string }) => void;
  "auction_group:withdraw": (payload: { auctionGroupId: string }) => void;
}



