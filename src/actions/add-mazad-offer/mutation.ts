"use server";
import { fetcher } from "@/utlis/fetcher";
import { BaseAPIResponse } from "@/models/global";
import { endpoints } from "../api-endpoints";
import { getTranslations } from "next-intl/server";

/**
 * These actions never throw: in production Next.js replaces a thrown server
 * action error with the generic "An error occurred in the Server Components
 * render" message, which hides the backend's validation errors (422).
 */
type SubmitListingResult =
  | { success: true; message?: string; data: any }
  | {
      success: false;
      /** Backend message (field errors joined); empty when the API sent none. */
      message: string;
      status?: number;
      errors?: Record<string, string[]>;
    };

function collectFieldErrors(
  raw: unknown,
): Record<string, string[]> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const entries: [string, unknown][] = Array.isArray(raw)
    ? [["_", raw]]
    : Object.entries(raw as Record<string, unknown>);
  const out: Record<string, string[]> = {};
  for (const [field, value] of entries) {
    const list = (Array.isArray(value) ? value : [value]).filter(
      (m): m is string => typeof m === "string" && m.trim() !== "",
    );
    if (list.length) out[field] = list;
  }
  return Object.keys(out).length ? out : undefined;
}

function toFailure(err: unknown): SubmitListingResult {
  const e = err as { status?: number; info?: unknown } | undefined;
  // Only read the body when the API answered; network errors carry no status.
  const body =
    e?.status && e.info && typeof e.info === "object"
      ? (e.info as Record<string, unknown>)
      : undefined;
  const errors = collectFieldErrors(body?.errors);
  const fieldMessages = errors
    ? Array.from(new Set(Object.values(errors).flat()))
    : [];
  const apiMessage =
    typeof body?.message === "string" ? body.message.trim() : "";

  return {
    success: false,
    message: fieldMessages.length ? fieldMessages.join(" ") : apiMessage,
    status: e?.status,
    ...(errors ? { errors } : {}),
  };
}

async function postListing(
  url: string,
  payload: unknown,
): Promise<SubmitListingResult> {
  try {
    const res = await fetcher<BaseAPIResponse<any>>(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (res?.success === false) {
      return {
        success: false,
        message: typeof res.message === "string" ? res.message : "",
      };
    }
    return { success: true, message: res?.message, data: res?.data };
  } catch (err) {
    return toFailure(err);
  }
}

export async function createOffer(payload: any) {
  return postListing(endpoints.mazad.offer, payload);
}

export async function createAuction(_payload: unknown) {
  const t = await getTranslations("INDIVIDUAL_AUCTION");
  return {
    success: false as const,
    message: t("admin_only"),
  };
}

export async function createAnnualAuction(payload: any) {
  const url = `${endpoints.mazad.annualAuctionSingle}/${payload.group_auction_id}/single-auctions`;
  return postListing(url, payload);
}

export async function submitListing(
  payload: any,
  offerType: string,
): Promise<SubmitListingResult> {
  if (offerType === "fixed") {
    return createOffer(payload);
  }
  if (payload?.group_auction_id) {
    return createAnnualAuction(payload);
  }
  return createAuction(payload);
}
