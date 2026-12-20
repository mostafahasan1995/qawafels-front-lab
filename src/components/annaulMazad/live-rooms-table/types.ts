import type { AuctionGroupDetails } from "@/actions/group-auctions";
import type { YearlyCloseOutcome } from "@/lib/socket/yearlyCloseRowStatus";

export type LiveRoom = AuctionGroupDetails;

export type AnimalLineage = {
  animal?: {
    name?: string | null;
    father_name?: string | null;
    mother_name?: string | null;
  } | null;
};

export interface SingleAuctionItem extends AnimalLineage {
  id: string | number;
  title?: string | null;
  status?: string | null;
  can_edit_status?: boolean;
  main_image?: { url?: string | null } | null;
  media_files?: { main_image?: { url?: string | null } | null } | null;
  main_image_url?: string | null;
}

export interface SingleAuctionListResponse {
  data?: unknown;
  items?: unknown[];
}

export interface RoomCollectionResponse {
  data?: {
    data?: LiveRoom[];
  };
}

export interface RoomDetailsResponse {
  data?: {
    single_auctions?: unknown[];
    items?: unknown[];
  };
}

export interface GatewayPaymentResult {
  success: boolean;
  message?: string;
  data?: {
    payment_url?: string | null;
    redirect_url?: string | null;
  } | null;
}

export interface WalletPaymentResult {
  success: boolean;
  message?: string;
  data?: boolean | null;
}

export interface LiveClosedSummary {
  auctionGroupId: string;
  finalPrice: number;
  winnerName: string | null;
  winnerPaddleUniqueId?: string | null;
  winnerPaddleNumber?: string | number | null;
  /** From socket `auction_group:closed` / REST; drives badge, winner column, offers */
  outcome: YearlyCloseOutcome;
}

export interface LiveRoomsTableProps {
  groupId: string;
  initialRooms: LiveRoom[];
  maxDays: number;
  animalType: "camel";
  auctionType?: "public" | "private";
  normalPaddlePrice?: number;
  premiumPaddlePrice?: number;
  onDayChange?: (day: number) => void;
  hideActions?: boolean;
  enablePurchaseOffers?: boolean;
  isResultsPage?: boolean;
  closedSummariesByRoomId?: Record<string, LiveClosedSummary>;
  activeAuctionGroupId?: string | null;
  /** When set with `activeAuctionGroupId`, overrides REST `winning_bid` for that room (socket live price). */
  activeRoomLivePrice?: number | null;
  hidePriceAndWinner?: boolean;
}

export interface StatusMeta {
  statusKey: string;
  statusLabel: string;
}

export type TranslationFn = (
  key: string,
  values?: Record<string, string | number | Date>,
) => string;
