import { io, Socket } from "socket.io-client";
import { YearlyServerToClientEvents, YearlyClientToServerEvents } from "./yearlyTypes";

let yearlySocket: Socket<YearlyServerToClientEvents, YearlyClientToServerEvents> | null = null;
let yearlyConnectionAttempts = 0;

const BASE =
  process.env.NEXT_PUBLIC_YEARLY_AUCTIONS_SOCKET_URL || "https://realtime-staging.qawafels.com";

const YEARLY_SOCKET_URL = `${BASE}/yearly-auctions`;

/**
 * Last-resort restart timer. After socket.io's internal reconnection budget is
 * exhausted (`reconnect_failed`), we keep trying to wake the connection back up
 * on a slow timer so a long-stale tab can self-heal once network/server return.
 */
let restartTimerId: ReturnType<typeof setTimeout> | null = null;
const RESTART_DELAY_MS = 15_000;

const clearRestartTimer = () => {
  if (restartTimerId) {
    clearTimeout(restartTimerId);
    restartTimerId = null;
  }
};

const scheduleRestart = (
  socket: Socket<YearlyServerToClientEvents, YearlyClientToServerEvents>,
) => {
  clearRestartTimer();
  restartTimerId = setTimeout(() => {
    restartTimerId = null;
    if (!socket.connected) {
      try {
        socket.connect();
      } catch {
        // ignore – the next visibility / online / watchdog tick will retry
      }
    }
  }, RESTART_DELAY_MS);
};

export const getYearlySocket = (
  token?: string
): Socket<YearlyServerToClientEvents, YearlyClientToServerEvents> => {
  if (!yearlySocket) {
    // Create socket connection - works with or without token
    // Unauthenticated users can connect to view auction updates
    yearlySocket = io(YEARLY_SOCKET_URL, {
      transports: ["polling"], // 🔴 Force polling for Passenger compatibility
      upgrade: false, // 🔴 Disable WebSocket upgrade attempts
      withCredentials: true,
      auth: token ? { token } : {},
      autoConnect: false, // Control connection manually
      reconnection: true,
      // Keep retrying forever; tabs left open for hours must recover after
      // network blips, server restarts or browser background-throttling.
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
      randomizationFactor: 0.5,
      timeout: 10_000,
      path: "/socket.io",
    });

    yearlySocket.on("connect_error", (error) => {
      yearlyConnectionAttempts++;
      // Only log errors after multiple attempts
      if (yearlyConnectionAttempts % 5 === 0) {
        console.warn("⚠️ Yearly socket connection warning:", error.message);
        console.warn("Attempting to connect to:", YEARLY_SOCKET_URL);
      }
    });

    yearlySocket.on("connect", () => {
      yearlyConnectionAttempts = 0; // Reset on successful connection
      clearRestartTimer();
      console.log("✅ Yearly socket connected successfully (polling mode)");
    });

    yearlySocket.on("disconnect", (reason) => {
      console.log("Yearly socket disconnected:", reason);
      // Some disconnect reasons (`io server disconnect`, `io client disconnect`)
      // skip socket.io's automatic reconnection. Schedule a manual restart so
      // we always come back online once the network/server recovers.
      if (reason === "io server disconnect" || reason === "io client disconnect") {
        scheduleRestart(yearlySocket!);
      }
    });

    // The manager-level `reconnect_failed` event fires when all reconnection
    // attempts have been used up. Schedule another wake-up – never give up.
    const manager = (yearlySocket.io as unknown) as {
      on?: (event: string, cb: (...args: unknown[]) => void) => void;
    };
    manager.on?.("reconnect_failed", () => {
      console.warn("⚠️ Yearly socket reconnect_failed – scheduling manual restart");
      scheduleRestart(yearlySocket!);
    });
  } else if (token) {
    const currentAuth = (yearlySocket.auth as any) || {};
    if (token !== currentAuth.token) {
      yearlySocket.auth = { token };
      if (yearlySocket.connected) {
        yearlySocket.disconnect();
        yearlySocket.connect();
      }
    }
  }

  return yearlySocket;
};

/**
 * Imperatively force the singleton socket to (re)connect. Returns the socket
 * instance so callers can chain follow-up emits after `connect()`.
 */
export const ensureYearlySocketConnected = (
  token?: string,
): Socket<YearlyServerToClientEvents, YearlyClientToServerEvents> => {
  const socket = getYearlySocket(token);
  if (!socket.connected) {
    try {
      socket.connect();
    } catch {
      // socket.io is forgiving here; if it's already connecting, no-op.
    }
  }
  return socket;
};

export const disconnectYearlySocket = () => {
  clearRestartTimer();
  if (yearlySocket) {
    yearlySocket.disconnect();
    yearlySocket = null;
    yearlyConnectionAttempts = 0;
  }
};
