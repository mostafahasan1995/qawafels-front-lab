"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

const CONTENT_SOCKET_URL =
  process.env.NEXT_PUBLIC_CONTENT_SOCKET_URL ||
  "https://realtime-staging.qawafels.com/content";

/**
 * Listens for `content:updated` broadcasts from the realtime service
 * (emitted by the dashboard after content/settings edits) and refetches
 * affected data instantly — no page reload needed.
 */
export default function ContentRealtimeBridge() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const scheduleRefresh = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        router.refresh();
      }, 500);
    };

    const socket = io(CONTENT_SOCKET_URL, {
      transports: ["polling"],
      upgrade: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      if (process.env.NODE_ENV === "development") {
        console.log("[ContentRealtime] connected:", socket.id);
      }
    });

    socket.on("content:updated", (payload: { keys?: string[] }) => {
      if (process.env.NODE_ENV === "development") {
        console.log("[ContentRealtime] content:updated", payload);
      }
      void queryClient.invalidateQueries({
        queryKey: ["general-settings"],
      });
      scheduleRefresh();
    });

    return () => {
      socket.removeAllListeners();
      socket.close();
      socketRef.current = null;
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [queryClient, router]);

  return null;
}
