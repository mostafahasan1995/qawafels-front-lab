"use client";

import {
  AUTH_SESSION_REFRESHED_EVENT,
  readAuthAction,
} from "@/lib/auth-refresh";

const REFRESH_ENDPOINT = "/api/auth/refresh";

export type ClientRefreshOutcome =
  | { token: string; shouldLogout: false }
  | { token: null; shouldLogout: boolean };

let refreshPromise: Promise<ClientRefreshOutcome> | null = null;

/**
 * Refreshes the httpOnly session through the Next route. All concurrent
 * callers share one request.
 */
export function refreshSessionClient(): Promise<ClientRefreshOutcome> {
  if (!refreshPromise) {
    refreshPromise = (async (): Promise<ClientRefreshOutcome> => {
      try {
        const response = await fetch(REFRESH_ENDPOINT, {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
          headers: { Accept: "application/json" },
        });
        const payload = await response.json().catch(() => null);

        if (
          response.ok &&
          typeof payload?.data?.access_token === "string" &&
          payload.data.access_token
        ) {
          window.dispatchEvent(
            new CustomEvent(AUTH_SESSION_REFRESHED_EVENT, {
              detail: payload.data,
            }),
          );
          return { token: payload.data.access_token, shouldLogout: false };
        }

        return {
          token: null,
          shouldLogout:
            response.status === 401 ||
            readAuthAction(payload) === "LOGIN_REQUIRED",
        };
      } catch {
        return { token: null, shouldLogout: false };
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}
