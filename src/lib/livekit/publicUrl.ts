/**
 * LiveKit WebSocket URL for browser clients.
 * Set in `.env` as `NEXT_PUBLIC_LIVEKIT_URL` (e.g. `wss://your-project.livekit.cloud`
 * or `https://your-host` — https is normalized to wss).
 */
export function getLiveKitWsUrl(): string {
  let raw = (process.env.NEXT_PUBLIC_LIVEKIT_URL || "").trim();
  if (!raw) return "";
  raw = raw.replace(/\/$/, "");
  if (raw.startsWith("http://")) {
    return `ws://${raw.slice("http://".length)}`;
  }
  if (raw.startsWith("https://")) {
    return `wss://${raw.slice("https://".length)}`;
  }
  return raw;
}
