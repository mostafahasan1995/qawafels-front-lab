import type {
  AnimalLineage,
  LiveRoom,
  RoomCollectionResponse,
  SingleAuctionItem,
  SingleAuctionListResponse,
} from "@/components/annaulMazad/live-rooms-table/types";
import { toMoneyNumber } from "@/lib/moneyParse";

export function buildAnimalDisplayName(
  item: AnimalLineage,
  fallback: string,
): string {
  const parts = [
    item.animal?.name,
    item.animal?.father_name,
    item.animal?.mother_name,
  ]
    .map((value) => (value || "").toString().trim())
    .filter((value): value is string => Boolean(value));

  return parts.length > 0 ? parts.join(" - ") : fallback;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isSingleAuctionItem(value: unknown): value is SingleAuctionItem {
  return (
    isRecord(value) &&
    (typeof value.id === "string" || typeof value.id === "number")
  );
}

export function toFiniteNumber(
  value: string | number | null | undefined,
): number {
  return toMoneyNumber(value, 0);
}

export function getErrorMessage(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined;
}

export function parseSingleAuctionsResponse(
  payload: SingleAuctionListResponse,
): SingleAuctionItem[] {
  const raw = payload.data;

  if (Array.isArray(raw)) {
    return raw.filter(isSingleAuctionItem);
  }

  if (isRecord(raw)) {
    if (Array.isArray(raw.data)) {
      return raw.data.filter(isSingleAuctionItem);
    }

    if (Array.isArray(raw.items)) {
      return raw.items.filter(isSingleAuctionItem);
    }
  }

  if (Array.isArray(payload.items)) {
    return payload.items.filter(isSingleAuctionItem);
  }

  return [];
}

export function formatDeadlineLabel(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;

  const value = raw.trim();
  if (!value) return null;

  const normalized = value.replace(" ", "T");
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return value;

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getOfferDeadline(room: LiveRoom | null): string | null {
  if (!room) return null;

  return (
    room.purchase_offer_deadline ??
    room.purchase_offer_deadline_at ??
    room.offer_deadline ??
    room.offer_end_date ??
    room.offer_end_at ??
    room.can_send_offer_until ??
    room.offers_end_at ??
    null
  );
}

export function getWinnerDisplayPaddle(room: LiveRoom): string | null {
  const uniqueId =
    room.winner_paddle_unique_id ??
    room.winner_paddle_uniqueId ??
    room.winner?.paddle_unique_id ??
    room.winner?.paddleUniqueId ??
    room.highest_bidder_paddle_unique_id ??
    room.highest_bidder_paddle_uniqueId ??
    room.highest_bidder?.paddle_unique_id ??
    room.highest_bidder?.paddleUniqueId ??
    null;

  if (uniqueId) return uniqueId;

  const paddleNumber =
    room.winner_paddle_number ??
    room.winner?.paddle_number ??
    room.winner?.paddleNumber ??
    room.highest_bidder_paddle_number ??
    room.highest_bidder?.paddle_number ??
    room.highest_bidder?.paddleNumber ??
    null;

  return paddleNumber != null && paddleNumber !== ""
    ? `#${paddleNumber}`
    : null;
}

export function getWinnerName(room: LiveRoom): string | null {
  return (
    room.winner_user?.name ??
    room.winner_name ??
    room.winner?.name ??
    room.highest_bidder_name ??
    room.highest_bidder?.name ??
    null
  );
}

/** True only when backend marks the current user as owner (snake_case or camelCase). */
export function isLiveRoomOwnerForCurrentUser(room: LiveRoom): boolean {
  const r = room as LiveRoom & { isOwner?: boolean | null };
  return r.is_owner === true || r.isOwner === true;
}

export async function safeFetchJson<T>(
  url: string,
  init: RequestInit,
): Promise<{ ok: boolean; json: T }> {
  try {
    const response = await fetch(url, init);
    const json = (await response.json().catch(() => ({}))) as T;
    return { ok: response.ok, json };
  } catch {
    return { ok: false, json: {} as T };
  }
}

export async function fetchRoomsForDay(params: {
  apiBase: string;
  groupId: string;
  token?: string;
  day?: number;
}): Promise<LiveRoom[]> {
  const dayQuery =
    typeof params.day === "number" ? `?day_number=${params.day}` : "";

  const { json } = await safeFetchJson<RoomCollectionResponse>(
    `${params.apiBase}/user/group-auctions/${params.groupId}/auction-groups${dayQuery}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(params.token
          ? { Authorization: `Bearer ${params.token}` }
          : undefined),
      },
      credentials: "omit",
    },
  );

  return Array.isArray(json.data?.data) ? json.data.data : [];
}

export function getRoomDay(room: LiveRoom): number {
  const rawDay = room.auction_day?.day_number;
  return Number.isFinite(rawDay) && Number(rawDay) > 0 ? Number(rawDay) : 1;
}

export function buildInitialRoomsByDay(
  initialRooms: LiveRoom[],
  days: number[],
): Map<number, LiveRoom[]> {
  const grouped = new Map<number, LiveRoom[]>();

  if (days.length > 0) {
    days.forEach((day) => grouped.set(day, []));
  }

  if (initialRooms.length === 0) {
    if (!grouped.has(1)) grouped.set(1, []);
    return grouped;
  }

  initialRooms.forEach((room) => {
    const day = days.length > 0 ? getRoomDay(room) : 1;
    const safeDay = grouped.has(day) ? day : 1;
    grouped.set(safeDay, [...(grouped.get(safeDay) ?? []), room]);
  });

  if (!grouped.has(1)) {
    grouped.set(1, initialRooms);
  }

  return grouped;
}
