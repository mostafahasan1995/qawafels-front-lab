import { io, Socket } from "socket.io-client";
import { ServerToClientEvents, ClientToServerEvents } from "./types";

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
let connectionAttempts = 0;

const SOCKET_URL =
  process.env.NEXT_PUBLIC_AUCTIONS_SOCKET_URL ||
  "https://realtime-staging.qawafels.com/auctions";

export const getSocket = (
  token?: string
): Socket<ServerToClientEvents, ClientToServerEvents> => {
  if (!socket) {
    // Create socket connection - works with or without token
    // Unauthenticated users can connect to view auction updates
    socket = io(SOCKET_URL, {
      transports: ["polling"], // 🔴 Force polling for Passenger compatibility
      upgrade: false, // 🔴 Disable WebSocket upgrade attempts
      withCredentials: true,
      auth: token ? { token } : {},
      autoConnect: false, // Control connection manually
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      path: "/socket.io",
    });

    // Add error handling - suppress repetitive connection errors
    socket.on("connect_error", (error) => {
      connectionAttempts++;
      // Only log errors after multiple attempts or for critical errors
      if (connectionAttempts % 5 === 0) {
        console.warn("Socket connection warning:", error.message);
        console.warn("Attempting to connect to:", SOCKET_URL);
      }
    });

    socket.on("connect", () => {
      connectionAttempts = 0; // Reset on successful connection
      console.log("✅ Socket connected successfully (polling mode)");
    });

    socket.on("disconnect", (reason) => {
      // Only log manual disconnections, not normal reconnection attempts
      if (reason === "io client disconnect" || reason === "io server disconnect") {
        console.log("Socket disconnected:", reason);
      }
    });
  } else if (token) {
    // Update auth token if provided (e.g., user logs in while viewing)
    // Note: Socket.IO will use this auth for future operations
    // Backend should handle auth on a per-event basis for sensitive operations
    const currentAuth = (socket.auth as any) || {};
    if (token !== currentAuth.token) {
      socket.auth = { token };
      // If we were already connected without token (or with a different token),
      // reconnect once so the server sees the new handshake auth.
      if (socket.connected) {
        socket.disconnect();
        socket.connect();
      }
    }
  }

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    connectionAttempts = 0;
  }
};


