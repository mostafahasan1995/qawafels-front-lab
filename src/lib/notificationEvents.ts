/**
 * Lightweight notification event bus using browser CustomEvent.
 * Allows the FCM foreground handler (in providers.tsx) to notify
 * any component (e.g. NotificationDropdown) about new messages
 * without requiring shared React state or context.
 */

const NOTIFICATION_EVENT = "qawafel:new-notification";

export type NotificationEventDetail = {
  title: string;
  body?: string;
  data?: Record<string, string>;
  /** ISO timestamp of when the event was emitted */
  timestamp: string;
};

/** Emit a new notification event (call from the FCM foreground handler). */
export function emitNewNotification(detail: NotificationEventDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<NotificationEventDetail>(NOTIFICATION_EVENT, { detail }),
  );
}

/**
 * Subscribe to new notification events.
 * @returns An unsubscribe function.
 */
export function onNewNotification(
  callback: (detail: NotificationEventDetail) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const handler = (e: Event) => {
    const detail = (e as CustomEvent<NotificationEventDetail>).detail;
    callback(detail);
  };

  window.addEventListener(NOTIFICATION_EVENT, handler);
  return () => window.removeEventListener(NOTIFICATION_EVENT, handler);
}
