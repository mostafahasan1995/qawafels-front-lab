"use client";

import { clearSessionOnly } from "@/actions/auth/logout";
import { AUTH_SESSION_CLEARED_EVENT } from "@/lib/auth-refresh";

let handling: Promise<void> | null = null;

/**
 * Call when any API returns 401 that cannot be refreshed. Clears user data and
 * redirects to home. Safe to call repeatedly and from client only.
 */
export function handleUnauthorized(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();

  if (!handling) {
    handling = (async () => {
      try {
        localStorage.removeItem("qawafel_logged_in");
        window.dispatchEvent(new Event(AUTH_SESSION_CLEARED_EVENT));
        await clearSessionOnly();
      } catch {
        // Cookie clearing is best-effort; still leave the app.
      } finally {
        const segments = window.location.pathname.split("/").filter(Boolean);
        const maybeLang = segments[0];
        const home =
          maybeLang === "ar" || maybeLang === "en" ? `/${maybeLang}` : "/";
        window.location.href = home;
      }
    })();
  }

  return handling;
}
