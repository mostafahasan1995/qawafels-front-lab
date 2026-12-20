export interface Bidder {
  id?: number | string;
  name: string;
  paddle: string | number;
  amount: number;
  timestamp?: string;
}

export type AuctionStatus =
  | "upcoming"
  | "active"
  | "ended"
  | "withdrawn"
  | "closed"
  | "accepted"
  | "sold"
  | "unsold";

export type AuctionType = "electronic" | "live";

export type AuctionReason =
  | "time"
  | "reserve_timeout"
  | "withdrawn"
  | "owner_close_below_reserve";

export interface AuctionStateBid {
  amount: number;
  userId: string;
  bidderName: string;
  timestamp: string;
  paddleNumber?: string | number | null;
}

export interface AuctionRealtimeParty {
  id: string;
  name: string;
  paddleNumber?: string | number | null;
  paddle_number?: string | number | null;
}

export interface AuctionStatePayload {
  auctionId: string;
  status: AuctionStatus;
  auctionType: AuctionType;
  currentPrice: number;
  highestBidder: AuctionRealtimeParty | null;
  marketEntryPrice: number | null;
  endTimeMs: number | null; // electronic
  closeAtMs: number | null; // live rolling timer
  reserveTriggered: boolean | null; // live
  reason?: AuctionReason;
  bids: AuctionStateBid[];
  type: AuctionType;
}

export interface BidCreatedPayload {
  auctionId: string;
  amount: number;
  bidder: AuctionRealtimeParty;
  timestamp: string;
  closeAtMs?: number | null; // live: new rolling expiry after reset
  endTimeMs?: number | null; // electronic: updated end time
}

export interface AuctionExtendedPayload {
  auctionId: string;
  newEndTimeMs: number;
}

export interface AuctionReserveTriggeredPayload {
  auctionId: string;
  closeAtMs: number;
}

export interface AuctionClosedPayload {
  auctionId: string;
  finalPrice: number;
  winnerId: string | null;
  reason?: string;
  winner?: AuctionRealtimeParty | null;
  winner_paddle_number?: string | number | null;
  winner_paddle_subscription_id?: string | null;
}

export interface SocketErrorPayload {
  code: string;
  message: string;
}

export interface ServerToClientEvents {
  "auction:state": (payload: AuctionStatePayload) => void;
  "bid:created": (payload: BidCreatedPayload) => void;
  "auction:extended": (payload: AuctionExtendedPayload) => void;
  "auction:reserveTriggered": (payload: AuctionReserveTriggeredPayload) => void;
  "auction:closed": (payload: AuctionClosedPayload) => void;
  error: (payload: SocketErrorPayload) => void;
}

export interface ClientToServerEvents {
  "auction:join": (payload: { auctionId: string }) => void;
  "auction:leave": (payload: { auctionId: string }) => void;
  "bid:place": (payload: { auctionId: string; amount: number }) => void;
  // Owner-only actions (validated by backend)
  "auction:withdraw": (payload: { auctionId: string }) => void;
  "auction:enterMarket": (payload: { auctionId: string }) => void;
  "auction:ownerFinalBid": (payload: {
    auctionId: string;
    amount: number;
  }) => void;
  // Optional, depending on backend support
  "auction:ownerCloseIfBelowReserve"?: (payload: { auctionId: string }) => void;
}
