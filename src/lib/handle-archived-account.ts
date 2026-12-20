"use client";

import type { AxiosInstance } from "axios";
import { getDefaultStore } from "jotai";
import { clearSessionOnly } from "@/actions/auth/logout";
import { archivedAccountModalOpenAtom } from "@/components/state/archivedAccountAtom";
import {
  isArchivedAccountLoginError,
} from "@/lib/archived-account-detect";

export {
  isArchivedAccountApiPayload,
  isArchivedAccountLoginError,
} from "@/lib/archived-account-detect";

let handlingArchived = false;

/** Server actions / fetcher errors use `status` + `info` body; axios uses `response`. */
export function tryHandleArchivedFromClientError(err: unknown): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const any = err as {
    response?: { status?: number; data?: unknown };
    status?: number;
    info?: unknown;
  };
  if (any?.response) {
    const s = any.response.status ?? 0;
    if (
      isArchivedAccountLoginError({
        status: s,
        info: any.response.data,
      })
    ) {
      return handleArchivedAccount().then(() => true);
    }
  }
  if (isArchivedAccountLoginError(err)) {
    return handleArchivedAccount().then(() => true);
  }
  return Promise.resolve(false);
}

/** Allow another archived flow after the user closed the modal. */
export function resetArchivedAccountHandling(): void {
  handlingArchived = false;
}

/**
 * Clears session cookie + opens global modal. Idempotent while the first run is in flight.
 */
export async function handleArchivedAccount(): Promise<void> {
  if (typeof window === "undefined") return;
  if (handlingArchived) return;
  handlingArchived = true;
  try {
    try {
      localStorage.removeItem("qawafel_logged_in");
    } catch {
      // ignore
    }
    await clearSessionOnly();
    getDefaultStore().set(archivedAccountModalOpenAtom, true);
  } catch (e) {
    console.error("[archived-account]", e);
    handlingArchived = false;
  }
}

export function attachArchivedAccountInterceptor(instance: AxiosInstance): void {
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const res = error?.response;
      if (
        res &&
        isArchivedAccountLoginError({
          status: res.status as number,
          info: res.data,
        })
      ) {
        await handleArchivedAccount();
      }
      return Promise.reject(error);
    },
  );
}
