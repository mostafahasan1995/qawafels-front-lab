"use client";

import axios, { type AxiosInstance } from "axios";
import { getDefaultStore } from "jotai";
import { api } from "@/lib/axios";
import { profileIncompleteModalOpenAtom } from "@/components/state/profileIncompleteAtom";

/**
 * The backend answers every /user/dashboard/* request from a user whose
 * profile is incomplete (no ID number yet) with:
 * 403 { success: false, message, profile_complete: false }
 */
export function isProfileIncompletePayload(
  data: unknown,
  status: number,
): boolean {
  if (status !== 403) return false;
  if (!data || typeof data !== "object") return false;
  return (data as { profile_complete?: unknown }).profile_complete === false;
}

/** Opens the global complete-profile form. Safe to call repeatedly. */
export function openCompleteProfileForm(): void {
  if (typeof window === "undefined") return;
  getDefaultStore().set(profileIncompleteModalOpenAtom, true);
}

function attachProfileIncompleteInterceptor(instance: AxiosInstance): void {
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const res = error?.response;
      if (res && isProfileIncompletePayload(res.data, res.status)) {
        openCompleteProfileForm();
      }
      return Promise.reject(error);
    },
  );
}

let installed = false;

/** Covers every axios call (default instance + `api`). Idempotent, client only. */
export function ensureProfileIncompleteAxiosInterceptors(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  attachProfileIncompleteInterceptor(axios);
  attachProfileIncompleteInterceptor(api);
}

/** For fetch() callers: reads a 403 body without consuming the response. */
export async function checkProfileIncompleteResponse(
  res: Response,
): Promise<void> {
  if (typeof window === "undefined" || res.status !== 403) return;
  try {
    const data = await res.clone().json();
    if (isProfileIncompletePayload(data, res.status)) {
      openCompleteProfileForm();
    }
  } catch {
    // Not a JSON body; nothing to do.
  }
}
