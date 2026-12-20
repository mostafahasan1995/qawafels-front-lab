"use client";
import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export const loginModalAtom = atom(false);

/**
 * What the visitor was trying to do when the login modal interrupted them
 * (e.g. buy a paddle). Set by the gated action, consumed by the same
 * component once the user is logged in, so the interrupted flow continues
 * instead of dead-ending after login. In-memory only: a page reload clears it.
 */
export type PendingLoginIntent =
  | "auction-paddle"
  | "yearly-paddle"
  | "single-auction-paddle"
  | "group-auction-paddle"
  | "camel-purchase";

export const pendingLoginIntentAtom = atom<PendingLoginIntent | null>(null);

export const langModalAtom = atom(false);
