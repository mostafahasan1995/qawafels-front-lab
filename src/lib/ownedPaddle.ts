import type { UserPaddle } from "@/lib/clientQueries";
import { formatPaddleDisplay } from "@/lib/utils";

/**
 * Helpers for "does this user already hold a usable paddle for this auction".
 *
 * The purchase endpoint (`/user/dashboard/payment/wallet`) answers with
 * `BaseAPIResponse<boolean>` — it does NOT return the new paddle number. The number
 * only becomes known after the `available-paddles` query refetches, so the UI has to
 * read it from the paddle list rather than from the purchase response.
 */

/**
 * `active` arrives as a boolean from some endpoints and as "1"/"0" from others, and is
 * absent from a few. Absent means "not stated" — `available-for-auction` only returns
 * paddles usable for that auction — so only an explicit falsey value rules a paddle out.
 */
const isNotActive = (paddle: UserPaddle): boolean => {
  const value = paddle.active as unknown;
  if (value === undefined || value === null) return false;
  if (typeof value === "boolean") return !value;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    return v === "0" || v === "false" || v === "";
  }
  return value === 0;
};

/**
 * A paddle the user can still use for this auction. `available-for-auction` is already
 * scoped to one auction, so anything it returns that is not explicitly unavailable or
 * consumed counts.
 */
export const isUsablePaddle = (paddle: UserPaddle): boolean => {
  if (!paddle) return false;
  if (paddle.is_available === false) return false;
  if (paddle.can_use_for_auction === false) return false;
  if (paddle.status === "consumed" || paddle.status === "expired") return false;
  return !isNotActive(paddle);
};

export const getUsablePaddles = (paddles?: UserPaddle[] | null): UserPaddle[] =>
  (paddles || []).filter(isUsablePaddle);

/**
 * Display label for a paddle, preferring the current `paddle_number` field over the
 * legacy `unique_id`, normalised the same way the rest of the app shows paddles.
 */
export const getPaddleLabel = (paddle?: UserPaddle | null): string => {
  if (!paddle) return "";
  const raw = paddle.paddle_number ?? paddle.unique_id;
  return formatPaddleDisplay(raw as string | number | null | undefined);
};

/** The paddle number to show the user, or "" when they hold none. */
export const getOwnedPaddleNumber = (
  paddles?: UserPaddle[] | null,
): string => {
  const usable = getUsablePaddles(paddles);
  for (const paddle of usable) {
    const label = getPaddleLabel(paddle);
    if (label) return label;
  }
  return "";
};

/** Backend rejects a second purchase with this message; detect it in either language. */
export const isAlreadyOwnsPaddleMessage = (message: unknown): boolean => {
  const text = String(message ?? "").toLowerCase();
  if (!text) return false;
  return (
    text.includes("active paddle") ||
    text.includes("already have a paddle") ||
    text.includes("مضرب فعال") ||
    text.includes("لديك مضرب")
  );
};
