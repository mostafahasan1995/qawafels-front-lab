import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { Socket } from "socket.io-client";
import { ensureYearlySocketConnected, getYearlySocket } from "./yearlySocketClient";
import {
  YearlyServerToClientEvents,
  YearlyClientToServerEvents,
  AuctionGroupStatePayload,
  AuctionGroupStartedPayload,
  AuctionGroupBidCreatedPayload,
  AuctionGroupReserveTriggeredPayload,
  AuctionGroupClosedPayload,
  BidRejectedPayload,
  PaddleDeactivatedPayload,
  AdminAnnouncementPayload,
  AuctionGroupPausedPayload,
  AuctionGroupResumedPayload,
} from "./yearlyTypes";
import { normalizeAuctionGroupStatePayload } from "./yearlyGroupStateNormalize";

function mergeAuctionGroupStatePause(
  payload: AuctionGroupStatePayload,
): AuctionGroupStatePayload {
  const pauseReason =
    payload.pauseReason ?? payload.pause_reason ?? null;
  const paused = payload.paused ?? payload.status === "paused";
  return { ...payload, pauseReason, pause_reason: pauseReason, paused };
}

/**
 * Reasons we may trigger a silent recovery cycle on the page.
 *
 * - `reconnect`         – socket.io fired `reconnect` after dropping
 * - `visibility`        – tab returned to foreground via `visibilitychange`
 * - `online`            – browser regained network via `online` event
 * - `focus`             – window regained focus
 * - `stale-watchdog`    – page is visible but no live event has arrived for a while
 * - `manual`            – consumer explicitly called `requestRecovery()`
 */
export type YearlyRecoveryReason =
  | "reconnect"
  | "visibility"
  | "online"
  | "focus"
  | "stale-watchdog"
  | "manual";

export type YearlyConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected"
  | "recovering";

interface UseYearlyAuctionSocketProps {
  auctionGroupId: string | null; // Can be null when waiting for first auction_group
  groupAuctionId: string; // Parent session ID
  token?: string;
  /** When true, placeBid does not emit. */
  isBidBlockedRef?: MutableRefObject<boolean>;
  onStarted?: (payload: AuctionGroupStartedPayload) => void;
  onState?: (payload: AuctionGroupStatePayload) => void;
  onBidCreated?: (payload: AuctionGroupBidCreatedPayload) => void;
  onReserveTriggered?: (payload: AuctionGroupReserveTriggeredPayload) => void;
  onClosed?: (payload: AuctionGroupClosedPayload) => void;
  onBidRejected?: (payload: BidRejectedPayload) => void;
  onPaddleDeactivated?: (payload: PaddleDeactivatedPayload) => void;
  onAnnouncement?: (payload: AdminAnnouncementPayload) => void;
  onPaused?: (payload: AuctionGroupPausedPayload) => void;
  onResumed?: (payload: AuctionGroupResumedPayload) => void;
  onError?: (payload: { code: string; message: string }) => void;
  /**
   * Called whenever a reconnect, tab return, online event or stale-watchdog
   * tick triggers a silent recovery. The page should refetch the latest live
   * state (e.g. via REST snapshot) so it doesn't depend on future events alone.
   */
  onRecover?: (reason: YearlyRecoveryReason) => void;
  /**
   * Stale threshold in milliseconds. While the page is visible and
   * `watchdogEnabledRef.current === true`, no live events arriving for this
   * long triggers a silent recovery. Defaults to 30 seconds.
   */
  staleThresholdMs?: number;
  /**
   * When this ref is `true`, the stale watchdog runs aggressively (auction is
   * live and we expect at least one event/heartbeat within `staleThresholdMs`).
   * When `false`, only the connectivity-based recovery paths run.
   */
  watchdogEnabledRef?: MutableRefObject<boolean>;
}

const DEFAULT_STALE_THRESHOLD_MS = 30_000;
const RECOVERY_THROTTLE_MS = 2_500;
const WATCHDOG_TICK_MS = 5_000;
const RECOVERY_PROBE_DELAY_MS = 7_000;

export const useYearlyAuctionSocket = ({
  auctionGroupId,
  groupAuctionId,
  token,
  isBidBlockedRef,
  onStarted,
  onState,
  onBidCreated,
  onReserveTriggered,
  onClosed,
  onBidRejected,
  onPaddleDeactivated,
  onAnnouncement,
  onPaused,
  onResumed,
  onError,
  onRecover,
  staleThresholdMs = DEFAULT_STALE_THRESHOLD_MS,
  watchdogEnabledRef,
}: UseYearlyAuctionSocketProps) => {
  const socketRef = useRef<Socket<YearlyServerToClientEvents, YearlyClientToServerEvents> | null>(null);

  // Store handlers in refs to avoid re-running socket effect
  const onStartedRef = useRef(onStarted);
  const onStateRef = useRef(onState);
  const onBidCreatedRef = useRef(onBidCreated);
  const onReserveTriggeredRef = useRef(onReserveTriggered);
  const onClosedRef = useRef(onClosed);
  const onBidRejectedRef = useRef(onBidRejected);
  const onPaddleDeactivatedRef = useRef(onPaddleDeactivated);
  const onAnnouncementRef = useRef(onAnnouncement);
  const onPausedRef = useRef(onPaused);
  const onResumedRef = useRef(onResumed);
  const onErrorRef = useRef(onError);
  const onRecoverRef = useRef(onRecover);
  const staleThresholdMsRef = useRef(staleThresholdMs);

  useEffect(() => {
    onStartedRef.current = onStarted;
    onStateRef.current = onState;
    onBidCreatedRef.current = onBidCreated;
    onReserveTriggeredRef.current = onReserveTriggered;
    onClosedRef.current = onClosed;
    onBidRejectedRef.current = onBidRejected;
    onPaddleDeactivatedRef.current = onPaddleDeactivated;
    onAnnouncementRef.current = onAnnouncement;
    onPausedRef.current = onPaused;
    onResumedRef.current = onResumed;
    onErrorRef.current = onError;
    onRecoverRef.current = onRecover;
    staleThresholdMsRef.current = staleThresholdMs;
  }, [
    onStarted,
    onState,
    onBidCreated,
    onReserveTriggered,
    onClosed,
    onBidRejected,
    onPaddleDeactivated,
    onAnnouncement,
    onPaused,
    onResumed,
    onError,
    onRecover,
    staleThresholdMs,
  ]);

  const currentAuctionGroupIdRef = useRef<string | null>(null);
  const groupAuctionIdRef = useRef<string>(groupAuctionId);
  const lastJoinedAuctionGroupIdRef = useRef<string | null>(null);
  const lastJoinAtRef = useRef<number>(0);
  const lastLeftAuctionGroupIdRef = useRef<string | null>(null);
  const hasJoinedGroupRoomRef = useRef<boolean>(false);

  // Stale-detection state. `lastEventAtRef` tracks the wall-clock time of the
  // last successful inbound live event. The watchdog uses this to detect
  // silent stale connections and trigger a recovery.
  const lastEventAtRef = useRef<number>(Date.now());
  const lastRecoverAtRef = useRef<number>(0);
  const recoveryFailuresRef = useRef<number>(0);

  const [connectionStatus, setConnectionStatus] =
    useState<YearlyConnectionStatus>("connecting");
  const [recoveryFailureCount, setRecoveryFailureCount] = useState<number>(0);
  const [lastEventAt, setLastEventAt] = useState<number>(Date.now());

  const bumpActivity = useCallback(() => {
    lastEventAtRef.current = Date.now();
    setLastEventAt(lastEventAtRef.current);
    if (recoveryFailuresRef.current !== 0) {
      recoveryFailuresRef.current = 0;
      setRecoveryFailureCount(0);
    }
  }, []);

  useEffect(() => {
    currentAuctionGroupIdRef.current = auctionGroupId;
  }, [auctionGroupId]);

  useEffect(() => {
    groupAuctionIdRef.current = groupAuctionId;
  }, [groupAuctionId]);

  /**
   * Imperative recovery: ensure the socket is connected, force-rejoin the
   * relevant rooms (bypassing dedupe), and notify the page so it can refetch
   * its REST snapshot. Throttled so visibility + focus + online events fired
   * in rapid succession don't spam the server.
   */
  const requestRecovery = useCallback(
    (reason: YearlyRecoveryReason) => {
      const now = Date.now();
      if (now - lastRecoverAtRef.current < RECOVERY_THROTTLE_MS) return;
      lastRecoverAtRef.current = now;

      const socket = socketRef.current;
      if (!socket) return;

      setConnectionStatus((prev) => (prev === "connected" && reason !== "stale-watchdog" ? prev : "recovering"));

      // Make sure the connection itself is alive.
      if (!socket.connected) {
        try {
          socket.connect();
        } catch {
          /* ignore – next recovery tick will retry */
        }
      }

      // Force-clear room dedupe so rejoins definitely emit. The server
      // typically responds to a join with a fresh `auction_group:state`,
      // which is our preferred snapshot path.
      hasJoinedGroupRoomRef.current = false;
      lastJoinedAuctionGroupIdRef.current = null;
      lastJoinAtRef.current = 0;
      lastLeftAuctionGroupIdRef.current = null;

      const gid = groupAuctionIdRef.current;
      const aid = currentAuctionGroupIdRef.current;

      if (socket.connected) {
        if (gid) {
          try {
            socket.emit("group_auction:join", { groupAuctionId: gid });
            hasJoinedGroupRoomRef.current = true;
          } catch {
            /* socket may have flipped between checks; ignore */
          }
        }
        if (aid) {
          try {
            socket.emit("auction_group:join", { auctionGroupId: aid });
            lastJoinedAuctionGroupIdRef.current = aid;
            lastJoinAtRef.current = Date.now();
          } catch {
            /* ignore */
          }
        }
      }

      // Let the page resync via REST / query invalidation.
      try {
        onRecoverRef.current?.(reason);
      } catch (err) {
        console.error("onRecover threw", err);
      }

      // If no live event arrives shortly after recovery, count this as a
      // failed attempt so the page can show a fallback warning / reload.
      const probeStart = lastEventAtRef.current;
      window.setTimeout(() => {
        const sock = socketRef.current;
        const stillStale = lastEventAtRef.current === probeStart;
        const stillDisconnected = !sock?.connected;
        if (stillStale || stillDisconnected) {
          recoveryFailuresRef.current += 1;
          setRecoveryFailureCount(recoveryFailuresRef.current);
          setConnectionStatus(stillDisconnected ? "disconnected" : "recovering");
        }
      }, RECOVERY_PROBE_DELAY_MS);
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Main socket effect: register listeners, manage rooms, expose `socketRef`.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const socket = getYearlySocket(token);
    socketRef.current = socket;

    if (socket.connected) {
      setConnectionStatus("connected");
    } else {
      setConnectionStatus("connecting");
    }

    const joinGroupRoom = () => {
      const gid = groupAuctionIdRef.current;
      if (!gid || hasJoinedGroupRoomRef.current) return;
      console.log(`🏛️ Attempting to join group_auction room: ${gid}`);
      socket.emit("group_auction:join", { groupAuctionId: gid });
      hasJoinedGroupRoomRef.current = true;
      console.log(`✅ Emitted group_auction:join for: ${gid}`);
    };

    const joinAuctionGroupRoom = (id: string | null) => {
      if (!id) return;
      const now = Date.now();
      if (lastJoinedAuctionGroupIdRef.current === id && now - lastJoinAtRef.current < 500) {
        return;
      }
      socket.emit("auction_group:join", { auctionGroupId: id });
      lastJoinedAuctionGroupIdRef.current = id;
      lastJoinAtRef.current = now;
      console.log(`🔗 Joined auction_group room: ${id}`);
    };

    const handleConnect = () => {
      console.log("✅ Yearly socket connected");
      bumpActivity();
      setConnectionStatus("connected");
      recoveryFailuresRef.current = 0;
      setRecoveryFailureCount(0);
      // Join group-level room first to receive auction_group:started events
      joinGroupRoom();
      // Then join current auction_group room if we have one
      lastJoinedAuctionGroupIdRef.current = null;
      joinAuctionGroupRoom(currentAuctionGroupIdRef.current);
    };

    const handleReconnect = () => {
      console.log("🔄 Yearly socket reconnected - forcing re-join");
      bumpActivity();
      setConnectionStatus("connected");
      // Re-join both rooms
      hasJoinedGroupRoomRef.current = false;
      joinGroupRoom();
      lastJoinedAuctionGroupIdRef.current = null;
      lastJoinAtRef.current = 0;
      joinAuctionGroupRoom(currentAuctionGroupIdRef.current);
      // Trigger snapshot resync via REST in case events were missed.
      try {
        onRecoverRef.current?.("reconnect");
      } catch (err) {
        console.error("onRecover threw on reconnect", err);
      }
    };

    const handleDisconnect = () => {
      setConnectionStatus("disconnected");
    };

    const handleConnectError = () => {
      setConnectionStatus((prev) => (prev === "connected" ? "disconnected" : prev));
    };

    // Event handlers using refs
    const handleStarted = (payload: AuctionGroupStartedPayload) => {
      console.log("🎬 auction_group:started", payload);
      bumpActivity();
      // Verify this event is for our group auction
      if (payload.groupAuctionId !== groupAuctionIdRef.current) {
        console.warn("⚠️ Ignoring started event for different group auction", payload.groupAuctionId);
        return;
      }
      // Auto-join the new auction_group room
      joinAuctionGroupRoom(payload.auctionGroupId);
      // Notify the component
      onStartedRef.current?.(payload);
    };

    const handleState = (payload: AuctionGroupStatePayload) => {
      bumpActivity();
      const cur = currentAuctionGroupIdRef.current;
      if (
        cur != null &&
        String(payload.auctionGroupId).trim() !== String(cur).trim()
      ) {
        console.warn("⚠️ Ignoring state for different auction group", payload.auctionGroupId);
        return;
      }
      const normalized = normalizeAuctionGroupStatePayload(
        payload as AuctionGroupStatePayload & Record<string, unknown>,
      );
      onStateRef.current?.(mergeAuctionGroupStatePause(normalized));
    };

    const handleBidCreated = (payload: AuctionGroupBidCreatedPayload) => {
      bumpActivity();
      if (payload.auctionGroupId !== currentAuctionGroupIdRef.current) {
        console.warn("⚠️ Ignoring bid for different auction group", payload.auctionGroupId);
        return;
      }
      onBidCreatedRef.current?.(payload);
    };

    const handleReserveTriggered = (payload: AuctionGroupReserveTriggeredPayload) => {
      bumpActivity();
      if (payload.auctionGroupId !== currentAuctionGroupIdRef.current) {
        console.warn("⚠️ Ignoring reserve for different auction group", payload.auctionGroupId);
        return;
      }
      onReserveTriggeredRef.current?.(payload);
    };

    const handleClosed = (payload: AuctionGroupClosedPayload) => {
      console.log("🏁 auction_group:closed", payload);
      bumpActivity();
      const pl = payload as any;
      const closedGroupId =
        payload.auctionGroupId ??
        pl.auction_group_id ??
        pl.auction_groupId ??
        null;
      const currentId = currentAuctionGroupIdRef.current;
      if (
        closedGroupId != null &&
        currentId != null &&
        String(closedGroupId).trim() !== String(currentId).trim()
      ) {
        console.warn(
          "⚠️ Ignoring close for different auction group",
          closedGroupId,
        );
        return;
      }
      onClosedRef.current?.(payload);
    };

    const handleBidRejected = (payload: BidRejectedPayload) => {
      console.warn("❌ bid:rejected", payload);
      bumpActivity();
      onBidRejectedRef.current?.(payload);
    };

    const handlePaddleDeactivated = (payload: PaddleDeactivatedPayload) => {
      console.log("🚫 paddle:deactivated", payload);
      bumpActivity();
      onPaddleDeactivatedRef.current?.(payload);
    };

    const handleAnnouncement = (payload: AdminAnnouncementPayload) => {
      console.log("📢 group_auction:announcement", payload);
      bumpActivity();
      // Only accept announcements for the current group auction
      if (payload.groupAuctionId !== groupAuctionIdRef.current) {
        console.warn("⚠️ Ignoring announcement for different group auction", payload.groupAuctionId);
        return;
      }
      onAnnouncementRef.current?.(payload);
    };

    const handleError = (payload: { code: string; message: string }) => {
      console.error("❌ Socket error", payload);
      onErrorRef.current?.(payload);
    };

    const handlePaused = (payload: AuctionGroupPausedPayload) => {
      bumpActivity();
      if (payload.groupAuctionId !== groupAuctionIdRef.current) return;
      const cur = currentAuctionGroupIdRef.current;
      if (
        cur != null &&
        String(payload.auctionGroupId).trim() !== String(cur).trim()
      ) {
        return;
      }
      console.log("⏸️ auction_group:paused", payload);
      onPausedRef.current?.(payload);
    };

    const handleResumed = (payload: AuctionGroupResumedPayload) => {
      bumpActivity();
      if (payload.groupAuctionId !== groupAuctionIdRef.current) return;
      const cur = currentAuctionGroupIdRef.current;
      if (
        cur != null &&
        String(payload.auctionGroupId).trim() !== String(cur).trim()
      ) {
        return;
      }
      console.log("▶️ auction_group:resumed", payload);
      onResumedRef.current?.(payload);
    };

    // Register listeners
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    (socket.io as any)?.on?.("reconnect", handleReconnect);
    socket.on("auction_group:started", handleStarted);
    socket.on("auction_group:state", handleState);
    socket.on("auction_group:paused", handlePaused);
    socket.on("auction_group:resumed", handleResumed);
    socket.on("bid:created", handleBidCreated);
    socket.on("auction_group:reserveTriggered", handleReserveTriggered);
    socket.on("auction_group:closed", handleClosed);
    socket.on("bid:rejected", handleBidRejected);
    socket.on("paddle:deactivated", handlePaddleDeactivated);
    socket.on("group_auction:announcement", handleAnnouncement);
    socket.on("error", handleError);

    // Connect if not already connected
    if (!socket.connected) {
      socket.connect();
    } else {
      // Already connected, join rooms immediately
      setTimeout(() => {
        joinGroupRoom();
        if (auctionGroupId) {
          joinAuctionGroupRoom(auctionGroupId);
        }
      }, 0);
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      (socket.io as any)?.off?.("reconnect", handleReconnect);
      socket.off("auction_group:started", handleStarted);
      socket.off("auction_group:state", handleState);
      socket.off("auction_group:paused", handlePaused);
      socket.off("auction_group:resumed", handleResumed);
      socket.off("bid:created", handleBidCreated);
      socket.off("auction_group:reserveTriggered", handleReserveTriggered);
      socket.off("auction_group:closed", handleClosed);
      socket.off("bid:rejected", handleBidRejected);
      socket.off("paddle:deactivated", handlePaddleDeactivated);
      socket.off("group_auction:announcement", handleAnnouncement);
      socket.off("error", handleError);

      // Leave auction_group room on unmount (keep group room for reconnection)
      if (currentAuctionGroupIdRef.current) {
        socket.emit("auction_group:leave", { auctionGroupId: currentAuctionGroupIdRef.current });
        console.log(`🔓 Unmounting: leaving auction_group room ${currentAuctionGroupIdRef.current}`);
      }
    };
  }, [auctionGroupId, token, groupAuctionId, bumpActivity]);

  // Handle room switching when auctionGroupId changes
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    const prevId = lastJoinedAuctionGroupIdRef.current;
    const nextId = auctionGroupId;

    if (prevId !== nextId) {
      if (prevId) {
        socket.emit("auction_group:leave", { auctionGroupId: prevId });
        console.log(`🔓 Switching rooms: leaving ${prevId}`);
      }
      if (nextId) {
        socket.emit("auction_group:join", { auctionGroupId: nextId });
        lastJoinedAuctionGroupIdRef.current = nextId;
        lastJoinAtRef.current = Date.now();
        console.log(`🔗 Switching rooms: joining ${nextId}`);
      }
    }
  }, [auctionGroupId]);

  // ---------------------------------------------------------------------------
  // Recovery effect: visibility / focus / online listeners + stale watchdog.
  // Refs let us safely run with empty deps, so listeners aren't churned every
  // time props change.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Coming back from background: ensure we're connected, rejoin and
        // refresh the snapshot. The browser may have throttled the polling
        // transport while we were hidden.
        ensureYearlySocketConnected();
        requestRecovery("visibility");
      }
    };

    const handleFocus = () => {
      ensureYearlySocketConnected();
      requestRecovery("focus");
    };

    const handleOnline = () => {
      ensureYearlySocketConnected();
      requestRecovery("online");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);

    // Stale-event watchdog. While the page is visible and the consumer says
    // the auction is live (`watchdogEnabledRef.current === true`), if no
    // realtime event has arrived for `staleThresholdMs`, run a recovery cycle.
    // We default to "watchdog enabled" if the consumer didn't pass a ref so
    // even non-active pages still self-heal connection drops.
    const intervalId = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      const enabled = watchdogEnabledRef ? watchdogEnabledRef.current : true;
      if (!enabled) return;

      const sock = socketRef.current;
      const idleFor = Date.now() - lastEventAtRef.current;
      const threshold = staleThresholdMsRef.current;

      if (!sock?.connected) {
        // Connection itself is down – nudge it back up.
        ensureYearlySocketConnected();
        if (idleFor > threshold) {
          requestRecovery("stale-watchdog");
        }
        return;
      }

      if (idleFor > threshold) {
        requestRecovery("stale-watchdog");
      }
    }, WATCHDOG_TICK_MS);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
      window.clearInterval(intervalId);
    };
  }, [requestRecovery, watchdogEnabledRef]);

  const placeBid = (amount: number) => {
    if (isBidBlockedRef?.current) return;
    if (socketRef.current && auctionGroupId) {
      socketRef.current.emit("bid:place", { auctionGroupId, amount });
    }
  };

  const enterMarket = (targetAuctionGroupId?: string) => {
    const targetId = targetAuctionGroupId || auctionGroupId;
    if (socketRef.current && targetId) {
      socketRef.current.emit("auction_group:enterMarket", { auctionGroupId: targetId });
    }
  };

  const withdrawAuctionGroup = (targetAuctionGroupId?: string) => {
    const targetId = targetAuctionGroupId || auctionGroupId;
    if (socketRef.current && targetId) {
      socketRef.current.emit("auction_group:withdraw", { auctionGroupId: targetId });
    }
  };

  return {
    socket: socketRef.current,
    placeBid,
    enterMarket,
    withdrawAuctionGroup,
    /** Imperatively request a connection-check, room re-join, and snapshot resync. */
    requestRecovery,
    /** Coarse connection state for UX (banners, indicators). */
    connectionStatus,
    /** Number of consecutive recovery attempts that didn't yield fresh events. */
    recoveryFailureCount,
    /** Wall-clock time of the last successful inbound live event. */
    lastEventAt,
  };
};
