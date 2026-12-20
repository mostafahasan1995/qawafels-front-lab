import { useEffect, useMemo, useRef, useState } from "react";
import { getSocket } from "./socketClient";
import {
  AuctionClosedPayload,
  AuctionExtendedPayload,
  AuctionRealtimeParty,
  AuctionReserveTriggeredPayload,
  AuctionStatePayload,
  AuctionStatus,
  AuctionType,
  BidCreatedPayload,
  ServerToClientEvents,
  SocketErrorPayload,
} from "./types";

export type AuctionRealtimeState = {
  auctionId: string;
  status: AuctionStatus;
  auctionType: AuctionType;
  currentPrice: number;
  highestBidder: AuctionRealtimeParty | null;
  marketEntryPrice: number | null;
  endTimeMs: number | null;
  closeAtMs: number | null;
  reserveTriggered: boolean | null;
  reason?: string;
};

type UseAuctionsRealtimeResult = {
  realtimeById: Record<string, AuctionRealtimeState>;
  emitWithdraw: (auctionId: string) => void;
  emitEnterMarket: (auctionId: string) => void;
  emitEnterMarketAmount: (auctionId: string, amount: number) => void;
  lastError: SocketErrorPayload | null;
};

const MAX_JOIN = 50;

export function useAuctionsRealtime(
  auctionIds: string[],
  token?: string,
): UseAuctionsRealtimeResult {
  const [realtimeById, setRealtimeById] = useState<
    Record<string, AuctionRealtimeState>
  >({});
  const [lastError, setLastError] = useState<SocketErrorPayload | null>(null);

  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const joinedRef = useRef<Set<string>>(new Set());

  const idsToJoin = useMemo(() => {
    // dedupe + cap
    const uniq = Array.from(new Set((auctionIds || []).filter(Boolean)));
    return uniq.slice(0, MAX_JOIN);
  }, [auctionIds]);

  useEffect(() => {
    const socket = getSocket(token);
    socketRef.current = socket;

    const handleConnect = () => {
      // Re-join all rooms on reconnect so server re-sends auction:state snapshots.
      joinedRef.current.forEach((id) =>
        socket.emit("auction:join", { auctionId: id }),
      );
    };

    const handleState = (payload: AuctionStatePayload) => {
      setRealtimeById((prev) => ({
        ...prev,
        [payload.auctionId]: {
          auctionId: payload.auctionId,
          status: payload.status,
          auctionType: payload.auctionType,
          currentPrice: payload.currentPrice,
          highestBidder: payload.highestBidder,
          marketEntryPrice: payload.marketEntryPrice,
          endTimeMs: payload.endTimeMs,
          closeAtMs: payload.closeAtMs,
          reserveTriggered: payload.reserveTriggered,
          reason: payload.reason,
        },
      }));
    };

    const handleBidCreated = (payload: BidCreatedPayload) => {
      setRealtimeById((prev) => {
        const cur = prev[payload.auctionId];
        if (!cur) return prev;
        return {
          ...prev,
          [payload.auctionId]: {
            ...cur,
            currentPrice: payload.amount,
            highestBidder: {
              id: payload.bidder.id,
              name: payload.bidder.name,
              paddleNumber: payload.bidder.paddleNumber,
            },
            closeAtMs:
              payload.closeAtMs !== undefined
                ? (payload.closeAtMs ?? null)
                : cur.closeAtMs,
            endTimeMs:
              payload.endTimeMs !== undefined
                ? (payload.endTimeMs ?? null)
                : cur.endTimeMs,
          },
        };
      });
    };

    const handleExtended = (payload: AuctionExtendedPayload) => {
      setRealtimeById((prev) => {
        const cur = prev[payload.auctionId];
        if (!cur) return prev;
        return {
          ...prev,
          [payload.auctionId]: {
            ...cur,
            endTimeMs: payload.newEndTimeMs,
          },
        };
      });
    };

    const handleReserveTriggered = (
      payload: AuctionReserveTriggeredPayload,
    ) => {
      setRealtimeById((prev) => {
        const cur = prev[payload.auctionId];
        if (!cur) return prev;
        return {
          ...prev,
          [payload.auctionId]: {
            ...cur,
            reserveTriggered: true,
            closeAtMs: payload.closeAtMs,
          },
        };
      });
    };

    const handleClosed = (payload: AuctionClosedPayload) => {
      setRealtimeById((prev) => {
        const cur = prev[payload.auctionId];
        if (!cur) return prev;
        return {
          ...prev,
          [payload.auctionId]: {
            ...cur,
            status: "closed",
            currentPrice: payload.finalPrice,
            reason: payload.reason,
            highestBidder: payload.winner
              ? {
                  ...payload.winner,
                  paddleNumber:
                    payload.winner.paddleNumber ??
                    payload.winner.paddle_number ??
                    payload.winner_paddle_number ??
                    null,
                }
              : cur.highestBidder,
          },
        };
      });
    };

    const handleError = (payload: SocketErrorPayload) => {
      setLastError(payload);
    };

    socket.on("connect", handleConnect);
    socket.on("auction:state", handleState);
    socket.on("bid:created", handleBidCreated);
    socket.on("auction:extended", handleExtended);
    socket.on("auction:reserveTriggered", handleReserveTriggered);
    socket.on("auction:closed", handleClosed);
    socket.on("error", handleError);

    if (!socket.connected) socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("auction:state", handleState);
      socket.off("bid:created", handleBidCreated);
      socket.off("auction:extended", handleExtended);
      socket.off("auction:reserveTriggered", handleReserveTriggered);
      socket.off("auction:closed", handleClosed);
      socket.off("error", handleError);
    };
  }, [token]);

  // Join/leave rooms based on current visible IDs
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const next = new Set(idsToJoin);
    const joined = joinedRef.current;

    // leave removed
    for (const id of Array.from(joined)) {
      if (!next.has(id)) {
        socket.emit("auction:leave", { auctionId: id });
        joined.delete(id);
      }
    }

    // join added
    for (const id of Array.from(next)) {
      if (!joined.has(id)) {
        socket.emit("auction:join", { auctionId: id });
        joined.add(id);
      }
    }
  }, [idsToJoin]);

  // Cleanup on unmount: leave all joined rooms
  useEffect(() => {
    return () => {
      const socket = socketRef.current;
      if (!socket) return;
      joinedRef.current.forEach((id) =>
        socket.emit("auction:leave", { auctionId: id }),
      );
      joinedRef.current.clear();
    };
  }, []);

  const emitWithdraw = (auctionId: string) => {
    const socket = socketRef.current;
    if (!socket || !auctionId) return;
    socket.emit("auction:withdraw", { auctionId });
  };

  const emitEnterMarket = (auctionId: string) => {
    const socket = socketRef.current;
    if (!socket || !auctionId) return;
    socket.emit("auction:enterMarket", { auctionId });
  };

  const emitEnterMarketAmount = (auctionId: string, amount: number) => {
    const socket = socketRef.current;
    if (!socket || !auctionId) return;
    socket.emit("auction:ownerFinalBid", { auctionId, amount });
  };

  return {
    realtimeById,
    emitWithdraw,
    emitEnterMarket,
    emitEnterMarketAmount,
    lastError,
  };
}
