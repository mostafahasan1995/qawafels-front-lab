import type { AuctionGroupStatePayload } from "./yearlyTypes";

type BidRow = AuctionGroupStatePayload["bids"][number];

/** REST/socket may send ms as number or string; empty string should not become 0. */
function coerceFiniteMs(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function normalizeBidEntry(raw: unknown): BidRow | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const amount = Number(b.amount ?? b.value);
  if (!Number.isFinite(amount)) return null;
  const userId = String(b.userId ?? b.user_id ?? "");
  const bidderName = String(b.bidderName ?? b.bidder_name ?? "");
  const timestamp = String(b.timestamp ?? b.created_at ?? "");
  const paddleRaw = b.paddleNumber ?? b.paddle_number;
  const paddleNumber =
    paddleRaw != null && paddleRaw !== "" && Number.isFinite(Number(paddleRaw))
      ? Number(paddleRaw)
      : undefined;
  const paddleUniqueRaw = b.paddleUniqueId ?? b.paddle_unique_id;
  const paddleUniqueId =
    paddleUniqueRaw != null && String(paddleUniqueRaw).trim()
      ? String(paddleUniqueRaw)
      : undefined;
  const row: BidRow = {
    amount,
    userId,
    bidderName,
    timestamp,
  };
  if (paddleNumber !== undefined) row.paddleNumber = paddleNumber;
  if (paddleUniqueId !== undefined) row.paddleUniqueId = paddleUniqueId;
  return row;
}

/** Coerce bid list from Redis / REST (supports `bid_history`, snake_case fields). */
export function coerceYearlyBidsArray(raw: unknown): BidRow[] {
  if (!Array.isArray(raw)) return [];
  const out: BidRow[] = [];
  for (const item of raw) {
    const row = normalizeBidEntry(item);
    if (row) out.push(row);
  }
  return out;
}

function normalizeHighestBidder(
  raw: unknown,
): AuctionGroupStatePayload["highestBidder"] {
  if (raw == null || raw === false) return null;
  if (typeof raw !== "object") return null;
  const h = raw as Record<string, unknown>;
  const id = String(h.id ?? h.userId ?? h.user_id ?? "").trim();
  const name = String(h.name ?? h.bidderName ?? h.bidder_name ?? "").trim();
  if (!id && !name) return null;
  const paddleRaw = h.paddleNumber ?? h.paddle_number;
  const paddleNumber =
    paddleRaw != null && paddleRaw !== "" && Number.isFinite(Number(paddleRaw))
      ? Number(paddleRaw)
      : undefined;
  const paddleUniqueRaw = h.paddleUniqueId ?? h.paddle_unique_id;
  const paddleUniqueId =
    paddleUniqueRaw != null && String(paddleUniqueRaw).trim()
      ? String(paddleUniqueRaw)
      : undefined;
  return {
    id: id || "0",
    name: name || "",
    ...(paddleNumber !== undefined ? { paddleNumber } : {}),
    ...(paddleUniqueId !== undefined ? { paddleUniqueId } : {}),
  };
}

/**
 * Normalize `auction_group:state` (and compatible REST snapshots) so UI always
 * gets a full bid list and numeric prices — e.g. after admin edits the only bid.
 */
export function normalizeAuctionGroupStatePayload(
  payload: AuctionGroupStatePayload & Record<string, unknown>,
): AuctionGroupStatePayload {
  const p = payload;
  const w = p as Record<string, unknown>;
  const bids = coerceYearlyBidsArray(p.bids ?? p.bid_history);

  const currentPrice = Number(p.currentPrice ?? p.current_price ?? 0);
  const startingPrice = Number(
    p.startingPrice ?? p.starting_price ?? currentPrice,
  );

  const marketRaw = w.marketEntryPrice ?? w.market_entry_price;
  const marketEntryPrice = coerceFiniteMs(marketRaw);

  const closeAtMs = coerceFiniteMs(w.closeAtMs ?? w.close_at_ms);
  const endTimeMs = coerceFiniteMs(w.endTimeMs ?? w.end_time_ms);

  const reserveTriggered = Boolean(
    p.reserveTriggered ?? p.reserve_triggered ?? false,
  );

  const highestBidder = normalizeHighestBidder(
    p.highestBidder ?? p.highest_bidder,
  );

  const timerRaw = w.timer;
  const timer =
    timerRaw === undefined
      ? undefined
      : timerRaw === null
        ? null
        : coerceFiniteMs(timerRaw);

  const timerEndMs =
    p.timerEndMs !== undefined
      ? p.timerEndMs === null
        ? null
        : Number(p.timerEndMs)
      : p.timer_end_ms !== undefined
        ? p.timer_end_ms === null
          ? null
          : Number(p.timer_end_ms)
        : undefined;

  const timerRemaining =
    p.timerRemaining !== undefined
      ? p.timerRemaining === null
        ? null
        : String(p.timerRemaining)
      : p.timer_remaining !== undefined
        ? p.timer_remaining === null
          ? null
          : String(p.timer_remaining)
        : undefined;

  const label = p.label != null ? String(p.label) : undefined;

  return {
    groupAuctionId: String(p.groupAuctionId ?? p.group_auction_id ?? ""),
    auctionGroupId: String(p.auctionGroupId ?? p.auction_group_id ?? ""),
    status: (p.status as AuctionGroupStatePayload["status"]) ?? "upcoming",
    paused: p.paused === true || p.status === "paused",
    pauseReason: (p.pauseReason ?? p.pause_reason ?? null) as string | null,
    pause_reason: (p.pauseReason ?? p.pause_reason ?? null) as string | null,
    currentPrice: Number.isFinite(currentPrice) ? currentPrice : 0,
    startingPrice: Number.isFinite(startingPrice) ? startingPrice : 0,
    marketEntryPrice:
      marketEntryPrice != null && Number.isFinite(marketEntryPrice)
        ? marketEntryPrice
        : null,
    closeAtMs:
      closeAtMs != null && Number.isFinite(closeAtMs) ? closeAtMs : null,
    endTimeMs:
      endTimeMs != null && Number.isFinite(endTimeMs) ? endTimeMs : null,
    highestBidder,
    reserveTriggered,
    bids,
    ...(label !== undefined ? { label } : {}),
    ...(timer !== undefined ? { timer } : {}),
    ...(timerEndMs !== undefined ? { timerEndMs } : {}),
    ...(timerRemaining !== undefined ? { timerRemaining } : {}),
  };
}

export type YearlyUiBidderRow = {
  name: string;
  paddle: number;
  paddleUniqueId?: string | null;
  amount: number;
  timestamp?: string;
  userId?: string;
};

function uiRowHasPaddle(row: YearlyUiBidderRow): boolean {
  if (row.paddleUniqueId != null && String(row.paddleUniqueId).trim() !== "") {
    return true;
  }
  return row.paddle != null && row.paddle !== 0;
}

type PaddleInfo = { paddle: number; paddleUniqueId?: string | null };

/**
 * A bidder's paddle is constant for the whole session, so we can cache it once
 * per `userId` and reuse it across the bid list. This survives out-of-order
 * `auction_group:state` deliveries that omit paddle fields (e.g. when state
 * arrives before `bid:created` or includes brand-new bids the client hasn't
 * seen yet).
 */
function buildPaddleByUserIdIndex(
  rows: YearlyUiBidderRow[],
  extra?: Iterable<[string, PaddleInfo]>,
): Map<string, PaddleInfo> {
  const out = new Map<string, PaddleInfo>();
  for (const r of rows) {
    if (!uiRowHasPaddle(r)) continue;
    const uid = r.userId != null ? String(r.userId).trim() : "";
    if (!uid) continue;
    if (!out.has(uid)) {
      out.set(uid, {
        paddle: r.paddle,
        paddleUniqueId: r.paddleUniqueId ?? null,
      });
    }
  }
  if (extra) {
    for (const [uid, info] of extra) {
      const key = String(uid).trim();
      if (!key) continue;
      if (!out.has(key) && (info.paddle || info.paddleUniqueId)) {
        out.set(key, info);
      }
    }
  }
  return out;
}

/**
 * Redis / `auction_group:state` snapshots often omit paddle fields on bid rows.
 * After `bid:created` the UI has rich rows; the following state sync would wipe
 * them. Re-apply paddle info from prior knowledge keyed by `userId` (a paddle
 * is constant per user per session).
 *
 * `extraPaddleByUserId` lets callers seed paddles from places other than the
 * previous bid list — e.g. the highest-bidder snapshot or the current user's
 * own subscription — so newly arrived bids show paddle data immediately.
 */
export function mergeYearlyUiBiddersPreservingPaddles(
  prev: YearlyUiBidderRow[],
  next: YearlyUiBidderRow[],
  extraPaddleByUserId?: Iterable<[string, PaddleInfo]> | Map<string, PaddleInfo>,
): YearlyUiBidderRow[] {
  const index = buildPaddleByUserIdIndex(prev, extraPaddleByUserId);
  if (!index.size) return next;

  return next.map((row) => {
    if (uiRowHasPaddle(row)) return row;
    const uid = row.userId != null ? String(row.userId).trim() : "";
    if (!uid) return row;
    const donor = index.get(uid);
    if (!donor) return row;
    return {
      ...row,
      paddle: row.paddle || donor.paddle || 0,
      paddleUniqueId: row.paddleUniqueId ?? donor.paddleUniqueId ?? null,
    };
  });
}

/** Convenience: ingest a list of bid rows and (optionally) a highestBidder into a userId→paddle map. */
export function collectPaddlesByUserId(
  sink: Map<string, PaddleInfo>,
  rows: YearlyUiBidderRow[] | null | undefined,
  highestBidder?: AuctionGroupStatePayload["highestBidder"],
): void {
  if (rows) {
    for (const r of rows) {
      if (!uiRowHasPaddle(r)) continue;
      const uid = r.userId != null ? String(r.userId).trim() : "";
      if (!uid) continue;
      if (!sink.has(uid)) {
        sink.set(uid, {
          paddle: r.paddle,
          paddleUniqueId: r.paddleUniqueId ?? null,
        });
      }
    }
  }
  if (highestBidder && highestBidderHasPaddle(highestBidder)) {
    const uid = String(highestBidder.id ?? "").trim();
    if (uid && !sink.has(uid)) {
      sink.set(uid, {
        paddle: highestBidder.paddleNumber ?? 0,
        paddleUniqueId: highestBidder.paddleUniqueId ?? null,
      });
    }
  }
}

export type YearlyHighestBidder = NonNullable<
  AuctionGroupStatePayload["highestBidder"]
>;

function highestBidderHasPaddle(h: YearlyHighestBidder): boolean {
  if (h.paddleUniqueId != null && String(h.paddleUniqueId).trim() !== "") {
    return true;
  }
  return h.paddleNumber != null && h.paddleNumber !== 0;
}

/**
 * State broadcasts may drop paddle fields while keeping the same leading bidder
 * id (or even drop the bidder entirely while the price stays > 0). We first try
 * to recover from `prev`, then from a `paddleByUserId` cache the consumer
 * maintains across events, so the displayed paddle never flickers back to "—"
 * for a user whose paddle is already known.
 */
export function mergeYearlyHighestBidderPreservingPaddle(
  prev: AuctionGroupStatePayload["highestBidder"],
  next: AuctionGroupStatePayload["highestBidder"],
  paddleByUserId?: Map<string, PaddleInfo>,
): AuctionGroupStatePayload["highestBidder"] {
  if (!next) return next;

  if (highestBidderHasPaddle(next)) return next;

  if (
    prev &&
    String(prev.id) === String(next.id) &&
    highestBidderHasPaddle(prev)
  ) {
    return {
      ...next,
      ...(prev.paddleNumber != null && prev.paddleNumber !== 0
        ? { paddleNumber: prev.paddleNumber }
        : {}),
      ...(prev.paddleUniqueId != null &&
      String(prev.paddleUniqueId).trim() !== ""
        ? { paddleUniqueId: prev.paddleUniqueId }
        : {}),
    };
  }

  if (paddleByUserId && next.id != null) {
    const donor = paddleByUserId.get(String(next.id).trim());
    if (donor && (donor.paddle || donor.paddleUniqueId)) {
      return {
        ...next,
        ...(donor.paddle ? { paddleNumber: donor.paddle } : {}),
        ...(donor.paddleUniqueId
          ? { paddleUniqueId: donor.paddleUniqueId }
          : {}),
      };
    }
  }

  return next;
}

export function mapYearlyStateBidsToUiBidders(
  bids: AuctionGroupStatePayload["bids"],
): YearlyUiBidderRow[] {
  return bids.map((b) => ({
    name: b.bidderName,
    paddle: b.paddleNumber || 0,
    paddleUniqueId: b.paddleUniqueId ?? null,
    amount: b.amount,
    timestamp: b.timestamp,
    userId: b.userId,
  }));
}

/** Map `getActiveAuctionGroup` (or similar REST) into the same shape as socket state. */
export function yearlyActiveRestPayloadToState(
  groupAuctionId: string,
  auctionGroupId: string,
  data: Record<string, unknown>,
): AuctionGroupStatePayload {
  return normalizeAuctionGroupStatePayload({
    groupAuctionId,
    auctionGroupId,
    status: (data.status as AuctionGroupStatePayload["status"]) ?? "active",
    currentPrice: data.currentPrice ?? data.current_price ?? 0,
    startingPrice: data.startingPrice ?? data.starting_price,
    marketEntryPrice: data.marketEntryPrice ?? data.market_entry_price,
    closeAtMs: data.closeAtMs ?? data.close_at_ms,
    endTimeMs: data.endTimeMs ?? data.end_time_ms,
    highestBidder: data.highestBidder ?? data.highest_bidder,
    reserveTriggered: data.reserveTriggered ?? data.reserve_triggered,
    bids: (data.bids ?? data.bid_history ?? []) as unknown[],
    label: data.label,
    timer: data.timer,
    timerEndMs: data.timerEndMs ?? data.timer_end_ms,
    timerRemaining: data.timerRemaining ?? data.timer_remaining,
    paused: data.paused === true || data.isPaused === true,
    pauseReason: data.pauseReason ?? data.pause_reason,
    pause_reason: data.pause_reason,
  } as AuctionGroupStatePayload & Record<string, unknown>);
}
