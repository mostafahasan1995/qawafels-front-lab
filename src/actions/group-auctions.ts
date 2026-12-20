"use server";

import { fetcher } from "@/utlis/fetcher";
import type { GroupAuctionsPagination } from "@/types/groupAuctionsList";
export type { GroupAuctionsPagination } from "@/types/groupAuctionsList";

export interface GroupAuction {
  id: string;
  unique_id: string;
  state: string;
  country: string;
  /** Auction venue coordinates from API (GroupAuctionShowResource) */
  lat?: string | number | null;
  lng?: string | number | null;
  auction_type: "private" | "public";
  auction_state: "live" | "upcoming" | "ended";
  availability_status:
    | "available_for_sellers"
    | "available_for_buyers"
    | string;
  animal_type: "camel" | string;
  sponsor: string;
  title: string;
  description: string;
  subscription_start_date: string | null;
  subscription_end_date: string | null;
  subscription_start_datetime?: string | null;
  subscription_end_datetime?: string | null;
  auction_start_date: string;
  auction_end_date?: string | null;
  work_start_time?: string | null;
  work_end_time?: string | null;
  auction_start_datetime?: string | null;
  auction_end_datetime?: string | null;
  timer?: {
    days?: number | null;
    hours?: number | null;
    minutes?: number | null;
    seconds?: number | null;
  } | null;
  total_participating_animals: string;
  logo: {
    id: number | null;
    url: string;
  };
  catalog?: {
    id: number | null;
    url: string;
  } | null;
  video_url: string | null;
  videos: {
    id?: number | null;
    url: string;
    position?: string | number | null;
  }[];
  participation_fee?: string | null;
  premium_paddle_price: string | null;
  normal_paddle_price: string | null;
  premium_use_times?: number | string | null;
  paddle_number?: string | number | null;
  can_buy_paddle?: boolean | null;
  can_send_offer?: boolean | null;
  max_allowed_day?: string | number | null;
  statistics?: {
    auction_groups?: {
      total?: string | number | null;
      sold?: string | number | null;
      unsold?: string | number | null;
      withdrawn?: string | number | null;
    } | null;
    paddles_count?: string | number | null;
  } | null;
  /** Localized rich HTML/string for current locale (GroupAuctionShowResource). */
  auction_terms?: string | null;
  can_delete?: boolean;
  /** Listen-only LiveKit JWT when auction is live and user is authenticated */
  stream_token?: string | null;
}

/** Laravel paginator + successResponse can nest OR flatten meta/links. */
interface GroupAuctionsPaginatedBody {
  data: GroupAuction[];
  links?: {
    first?: string | null;
    last?: string | null;
    prev?: string | null;
    next?: string | null;
  };
  meta?: {
    path?: string;
    per_page?: number;
    next_cursor?: string | null;
    prev_cursor?: string | null;
    current_page?: number;
    last_page?: number;
    total?: number;
    from?: number;
    to?: number;
  };
}

interface GroupAuctionsResponse {
  success: boolean;
  message: string;
  /** Nested paginator: { data: [...], meta, links } */
  data: GroupAuctionPaginatedNested | GroupAuction[] | GroupAuctionsPaginatedBody;
  meta?: GroupAuctionsPaginatedBody["meta"];
  links?: GroupAuctionsPaginatedBody["links"];
}

interface GroupAuctionPaginatedNested {
  data: GroupAuction[];
  links?: GroupAuctionsPaginatedBody["links"];
  meta?: GroupAuctionsPaginatedBody["meta"];
}

const DEFAULT_GROUP_AUCTIONS_PER_PAGE = 20;

export interface GetGroupAuctionsParams {
  per_page?: number;
  page?: number;
  cursor?: string;
  animal_type?: "camel";
  auction_type?: "public" | "private";
  auction_state?: "upcoming" | "live" | "ended";
  search?: string;
  state_id?: string | number;
}

export interface GroupAuctionsListResult {
  items: GroupAuction[];
  pagination: GroupAuctionsPagination;
}

function buildGroupAuctionsQueryString(
  params?: GetGroupAuctionsParams,
): string {
  const q = new URLSearchParams();
  const perPage = Math.min(
    100,
    Math.max(1, Math.round(params?.per_page ?? DEFAULT_GROUP_AUCTIONS_PER_PAGE)),
  );
  q.set("per_page", String(perPage));
  if (params?.cursor) {
    q.set("cursor", params.cursor);
  } else if (params?.page != null && params.page >= 1) {
    q.set("page", String(Math.floor(params.page)));
  }
  if (params?.animal_type) {
    q.set("animal_type", params.animal_type);
  }
  if (params?.auction_type) {
    q.set("auction_type", params.auction_type);
  }
  if (params?.auction_state) {
    q.set("auction_state", params.auction_state);
  }
  if (params?.search != null && String(params.search).trim() !== "") {
    q.set("search", String(params.search).trim());
  }
  if (params?.state_id != null && String(params.state_id) !== "") {
    q.set("state_id", String(params.state_id));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

type GroupAuctionsMeta = NonNullable<GroupAuctionsPaginatedBody["meta"]>;
type GroupAuctionsLinks = NonNullable<GroupAuctionsPaginatedBody["links"]>;

/**
 * Laravel paginator JSON is often either:
 * - `{ data: { data: [], meta, links } }` (Resource::collection wrapped), or
 * - `{ data: [], meta, links }` (meta/links siblings of the items array).
 */
function extractGroupAuctionsPaginatorParts(
  res: GroupAuctionsResponse | null | undefined,
): {
  items: GroupAuction[];
  meta: GroupAuctionsMeta;
  links: GroupAuctionsLinks | undefined;
} {
  if (!res) {
    return { items: [], meta: {}, links: undefined };
  }
  const d = res.data;

  if (d && typeof d === "object" && !Array.isArray(d)) {
    const nested = d as GroupAuctionPaginatedNested;
    if (Array.isArray(nested.data)) {
      return {
        items: nested.data,
        meta: { ...(nested.meta ?? {}), ...(res.meta ?? {}) },
        links: nested.links ?? res.links,
      };
    }
  }

  if (Array.isArray(d)) {
    return { items: d, meta: { ...(res.meta ?? {}) }, links: res.links };
  }

  return { items: [], meta: { ...(res.meta ?? {}) }, links: res.links };
}

function normalizeGroupAuctionsPagination(
  meta: GroupAuctionsMeta,
  links: GroupAuctionsLinks | undefined,
  itemCount: number,
  fallbackPerPage: number,
): GroupAuctionsPagination {
  const perPage =
    Number(meta.per_page) > 0 ? Number(meta.per_page) : fallbackPerPage;
  const totalKnown = Number(meta.total);
  const hasTrustedTotal =
    Number.isFinite(totalKnown) && totalKnown >= 0;

  const currentRaw = Number(meta.current_page);
  const current =
    Number.isFinite(currentRaw) && currentRaw > 0 ? currentRaw : 1;

  const linkNext = links?.next;
  const hasLinkNext =
    typeof linkNext === "string" && linkNext.length > 0;

  let last = Number(meta.last_page);
  const lastFromMeta = Number.isFinite(last) && last >= 1;

  if (!lastFromMeta) {
    if (hasTrustedTotal) {
      last = Math.max(1, Math.ceil(totalKnown / perPage));
    } else if (hasLinkNext || itemCount >= perPage) {
      last = current + 1;
    } else {
      last = current;
    }
  }

  const total = hasTrustedTotal ? totalKnown : itemCount;

  const nextCursor =
    meta.next_cursor != null && meta.next_cursor !== ""
      ? String(meta.next_cursor)
      : null;

  let hasMore = false;
  if (links && Object.prototype.hasOwnProperty.call(links, "next")) {
    hasMore = hasLinkNext;
  } else if (
    Number.isFinite(Number(meta.last_page)) &&
    Number.isFinite(Number(meta.current_page))
  ) {
    hasMore = current < last;
  } else if (nextCursor) {
    hasMore = true;
  } else if (hasTrustedTotal) {
    const to = Number(meta.to);
    if (Number.isFinite(to)) {
      hasMore = to < totalKnown;
    } else {
      hasMore = (current - 1) * perPage + itemCount < totalKnown;
    }
  } else {
    hasMore = itemCount >= perPage;
  }

  return {
    current_page: current,
    last_page: last,
    per_page: perPage,
    total,
    has_more: hasMore,
    next_cursor: nextCursor,
  };
}

/**
 * Paginated group auctions. Backend may use page or cursor pagination; pass `cursor`
 * from the previous response’s `pagination.next_cursor` for “load more”.
 */
export async function getGroupAuctions(
  params?: GetGroupAuctionsParams,
): Promise<GroupAuctionsListResult> {
  const fallbackPerPage = Math.min(
    100,
    Math.max(
      1,
      Math.round(params?.per_page ?? DEFAULT_GROUP_AUCTIONS_PER_PAGE),
    ),
  );
  const qs = buildGroupAuctionsQueryString(params);
  const res = await fetcher<GroupAuctionsResponse>(
    `/user/group-auctions${qs}`,
    {
      method: "GET",
      next: { revalidate: 0 },
      fallback: {
        success: false,
        message: "",
        data: [],
      },
    },
  );
  const { items, meta, links } = extractGroupAuctionsPaginatorParts(res);
  const pagination = normalizeGroupAuctionsPagination(
    meta,
    links,
    items.length,
    fallbackPerPage,
  );
  return { items, pagination };
}

interface SingleGroupAuctionResponse {
  success: boolean;
  message: string;
  data: GroupAuction;
}

export async function getGroupAuctionById(id: string) {
  const res = await fetcher<SingleGroupAuctionResponse>(
    `/user/group-auctions/${id}`,
    {
      method: "GET",
      next: { revalidate: 0 },
    },
  );

  return res.data;
}

export interface SingleAuction {
  id: string;
  unique_id: string;
  is_group: boolean;
  auction_start_time: string | null;
  auction_end_time: string | null;
  status: string;
  auction_state: string;
  title: string;
  description: string;
  country: string;
  state: string;
  breed: string;
  animal_color: string;
  main_image: {
    id: number | null;
    url: string;
  };
  premium_use_times?: number | string | null;
  paddle_number?: string | number | null;
  can_buy_paddle?: boolean | null;
}

export interface GroupSingleAuctionsResponse {
  success: boolean;
  message: string;
  data: {
    data: SingleAuction[];
    links: {
      first: string | null;
      last: string | null;
      prev: string | null;
      next: string | null;
    };
    meta: {
      path: string;
      per_page: number;
      next_cursor: string | null;
      prev_cursor: string | null;
    };
  };
}

export async function getGroupSingleAuctions(
  groupId: string,
  cursor?: string,
  auctionGroupId?: string,
): Promise<GroupSingleAuctionsResponse> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (auctionGroupId) params.set("auction_group_id", auctionGroupId);
  const query = params.toString() ? `?${params.toString()}` : "";

  const res = await fetcher<GroupSingleAuctionsResponse>(
    `/user/group-auctions/${groupId}/single-auctions${query}`,
    {
      method: "GET",
      next: { revalidate: 0 },
      fallback: {
        success: false,
        message: "",
        data: {
          data: [],
          links: { first: null, last: null, prev: null, next: null },
          meta: {
            path: "",
            per_page: 20,
            next_cursor: null,
            prev_cursor: null,
          },
        },
      },
    },
  );

  return res;
}

export interface DashboardSingleAuction {
  id: string;
  unique_id: string;
  animal: {
    name: string;
    father_name?: string;
    mother_name?: string;
    mother_father_name?: string;
    date_of_birth?: string | null;
  };
  country: string;
  state: string;
  owner_name?: string;
  status: string;
  auction_state: string;
  description?: string;
  main_image?: {
    id: number | null;
    url: string;
  };
  can_edit_status?: boolean;
  auction_group_id?: string | null;
}

export interface DashboardSingleAuctionsResponse {
  success: boolean;
  message: string;
  data: {
    data: DashboardSingleAuction[];
    links: {
      first: string | null;
      last: string | null;
      prev: string | null;
      next: string | null;
    };
    meta: {
      path: string;
      per_page: number;
      next_cursor: string | null;
      prev_cursor: string | null;
    };
  };
}

export async function getDashboardGroupSingleAuctions(
  groupAuctionId: string,
): Promise<DashboardSingleAuctionsResponse> {
  const res = await fetcher<DashboardSingleAuctionsResponse>(
    `/user/dashboard/group-auctions/${groupAuctionId}/single-auctions`,
    {
      method: "GET",
      next: { revalidate: 0 },
    },
  );

  return res;
}

export interface SingleAuctionDetails {
  id: string;
  unique_id: string;
  description: string;
  status: string;
  auction_state: string;
  state: string;
  country: string;
  starting_price: string;
  market_entry_price: string;
  videos: string[];
  media_files: {
    main_image?: { id: number; url: string };
    additional_images?: { id: number; url: string }[];
    medical_exam_certificate?: { id: number; url: string };
    info_certificate?: { id: number; url: string };
    owner_document?: { id: number; url: string } | null;
    video?: { id: number; url: string } | null;
  };
  camel?: {
    id: string;
    animal_color: string;
    name: string;
    father_name: string;
    mother_name: string;
    mother_father_name: string;
    gender: string;
    date_of_birth: string | null;
    breed: string;
    height: string;
    type: string;
    /** @deprecated rollout */
    is_pregnant?: boolean | null;
    vaccination_status?: string | null;
  };
  owner?: {
    name: string;
    phone: string;
    country: string;
    state: string;
  };
  can_edit_status: boolean;
  can_edit_details: boolean;
  auction_group_id: string | null;
  group_order: number | null;
}

export interface SingleAuctionDetailsResponse {
  success: boolean;
  message: string;
  data: SingleAuctionDetails;
}

export async function getDashboardSingleAuctionDetails(
  singleAuctionId: string,
): Promise<SingleAuctionDetailsResponse> {
  const res = await fetcher<SingleAuctionDetailsResponse>(
    `/user/dashboard/single-auctions/${singleAuctionId}`,
    {
      method: "GET",
      next: { revalidate: 0 },
    },
  );

  return res;
}

export async function updateDashboardSingleAuction(
  singleAuctionId: string,
  payload: any,
): Promise<{ success: boolean; message: string; data?: any }> {
  const res = await fetcher<{ success: boolean; message: string; data?: any }>(
    `/user/dashboard/single-auctions/${singleAuctionId}`,
    {
      method: "POST",
      body: JSON.stringify({ _method: "put", ...payload }),
    },
  );

  return res;
}

export async function deleteDashboardSingleAuction(
  singleAuctionId: string,
): Promise<{ success: boolean; message: string }> {
  const res = await fetcher<{ success: boolean; message: string }>(
    `/user/dashboard/single-auctions/${singleAuctionId}`,
    {
      method: "DELETE",
    },
  );

  return res;
}

export interface ActiveAuctionGroupResponse {
  success: boolean;
  data: {
    activeAuctionGroupId: string | null;
    status: "active" | "closed" | "upcoming" | "paused" | null;
    currentPrice?: number;
    current_price?: number;
    startingPrice?: number;
    starting_price?: number;
    marketEntryPrice?: number | null;
    market_entry_price?: number | null;
    closeAtMs?: number | null;
    close_at_ms?: number | null;
    endTimeMs?: number | null;
    end_time_ms?: number | null;
    reserveTriggered?: boolean;
    reserve_triggered?: boolean;
    highestBidder?: {
      id: string;
      name: string;
      paddleNumber?: number;
      paddleUniqueId?: string;
    } | null;
    highest_bidder?: {
      id: string;
      name: string;
      paddleNumber?: number;
      paddleUniqueId?: string;
    } | null;
    bids?: unknown[];
    bid_history?: unknown[];
    label?: string;
    timer?: number | null;
    timerEndMs?: number | null;
    timer_end_ms?: number | null;
    timerRemaining?: string | null;
    timer_remaining?: string | null;
    isPaused?: boolean;
    paused?: boolean;
    pauseReason?: string | null;
    pause_reason?: string | null;
  };
}

/**
 * REST fallback to discover the currently active auction_group for a group_auction.
 * This helps when socket connects but hasn't received auction_group:started yet.
 *
 * NOTE: This endpoint requires backend implementation. If it returns 404,
 * the system will rely solely on socket events.
 */
export async function getActiveAuctionGroup(
  groupAuctionId: string,
): Promise<ActiveAuctionGroupResponse["data"] | null> {
  try {
    const res = await fetcher<ActiveAuctionGroupResponse>(
      `/internal/group-auctions/${groupAuctionId}/active-auction-group`,
      {
        method: "GET",
      },
    );
    return res.data;
  } catch (error: any) {
    // If endpoint doesn't exist (404), fail silently - backend not implemented yet
    if (error?.status === 404) {
      console.log(
        "ℹ️ REST fallback endpoint not available (backend not implemented yet), relying on socket events",
      );
      return null;
    }
    // Log other errors
    console.warn(
      "⚠️ Failed to fetch active auction group:",
      error?.message || error,
    );
    return null;
  }
}

export interface AuctionGroupRoom {
  id: string;
  first_single_auction_id?: string | null;
  name?: string | null;
  day_order?: string | number | null;
  starting_price?: string | number | null;
  market_entry_price?: string | number | null;
  normal_paddle_price?: string | number | null;
  premium_paddle_price?: string | number | null;
  status?: string | null;
  single_auctions_count?: string | number | null;
  /** When the list/detail API embeds singles, prefer `length` over `single_auctions_count`. */
  single_auctions?: unknown[] | null;
  main_image?: { id?: number | null; url?: string };
  owner_name?: string | null;
  premium_use_times?: number | string | null;
  paddle_number?: string | number | null;
  /** When true, the authenticated user owns this auction group / lot. */
  is_owner?: boolean | null;
  can_buy_paddle?: boolean | null;
  can_send_offer?: boolean | null;
  /** Winning bid created_at as Y-m-d when status is sold and winning_bid is loaded */
  purchasing_date?: string | null;
  purchase_offer_deadline?: string | null;
  purchase_offer_deadline_at?: string | null;
  offer_deadline?: string | null;
  offer_end_date?: string | null;
  offer_end_at?: string | null;
  can_send_offer_until?: string | null;
  offers_end_at?: string | null;
  winning_bid?: {
    id?: string | null;
    amount?: string | number | null;
    status?: string | null;
    source?: string | null;
  } | null;
  winner_user?: {
    id?: string | null;
    name?: string | null;
    phone?: string | null;
  } | null;
  auction_day?: {
    day_number?: number | null;
  } | null;
  // Winner information - paddle fields
  winner_name?: string | null;
  winner_paddle_unique_id?: string | null;
  winner_paddle_uniqueId?: string | null;
  winner_paddle_number?: string | number | null;
  winner?: {
    name?: string | null;
    paddle_unique_id?: string | null;
    paddleUniqueId?: string | null;
    paddle_number?: string | number | null;
    paddleNumber?: string | number | null;
  } | null;
  highest_bidder_name?: string | null;
  highest_bidder_paddle_unique_id?: string | null;
  highest_bidder_paddle_uniqueId?: string | null;
  highest_bidder_paddle_number?: string | number | null;
  highest_bidder?: {
    name?: string | null;
    paddle_unique_id?: string | null;
    paddleUniqueId?: string | null;
    paddle_number?: string | number | null;
    paddleNumber?: string | number | null;
  } | null;
  /** Present on ended / results auction groups (e.g. unsold rooms). */
  info_final_bid?: {
    subscribers_count?: string | number | null;
    last_bid_user?: unknown;
    lowest_offer_value?: string | number | null;
    final_bid_amount?: string | number | null;
  } | null;
}

export interface AuctionGroupDetails extends AuctionGroupRoom {
  animal?: {
    id?: string;
    name?: string;
    age?: string | number;
    breed?: string;
    color?: string;
    father_name?: string;
    mother_name?: string;
    mother_father_name?: string;
    date_of_birth?: string | null;
    unique_id?: string;
  };
  owner?: {
    name?: string | null;
    phone?: string | null;
    country?: string | null;
    state?: string | null;
  } | null;
  description?: string;
}

export interface AuctionGroupsResponse {
  success: boolean;
  message: string;
  data: {
    data: AuctionGroupRoom[];
    links?: {
      first: string | null;
      last: string | null;
      prev: string | null;
      next: string | null;
    };
    meta?: {
      path?: string;
      per_page?: number;
      next_cursor?: string | null;
      prev_cursor?: string | null;
    };
  };
}

export async function getAuctionGroups(groupId: string, cursor?: string) {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  const res = await fetcher<AuctionGroupsResponse>(
    `/user/group-auctions/${groupId}/auction-groups${query}`,
    {
      method: "GET",
      next: { revalidate: 0 },
      fallback: {
        success: false,
        message: "",
        data: {
          data: [],
          links: { first: null, last: null, prev: null, next: null },
          meta: {
            path: "",
            per_page: 20,
            next_cursor: null,
            prev_cursor: null,
          },
        },
      },
    },
  );

  return res;
}

export interface SingleAuctionGroupResponse {
  success: boolean;
  message: string;
  data: AuctionGroupDetails;
}

/**
 * Fetch detailed information about a specific auction_group (room)
 * This includes animal details, images, breed, age, etc.
 */
export async function getAuctionGroupById(
  groupAuctionId: string,
  auctionGroupId: string,
): Promise<AuctionGroupDetails | null> {
  try {
    const res = await fetcher<SingleAuctionGroupResponse>(
      `/user/group-auctions/${groupAuctionId}/auction-groups/${auctionGroupId}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
    return res.data;
  } catch (error: any) {
    console.error("Failed to fetch auction group details:", error);
    return null;
  }
}
