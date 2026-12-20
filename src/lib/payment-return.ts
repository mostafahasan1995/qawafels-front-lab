/**
 * Payment return navigation after Telr: backend stores canonical return_path; we mirror
 * gateway_payment_id + return_path locally until the user leaves /payment/* manually.
 * Success/declined/cancelled pages stay visible until the user clicks (no auto-redirect).
 */

/** Legacy key from older builds; still read as last-resort fallback. */
export const PAYMENT_RETURN_STORAGE_KEY = "payment_return_url";

const GATEWAY_META_KEY = "qawafel_gateway_payment_meta";

const MAX_PATH_LENGTH = 2048;

export type StoredGatewayPaymentMeta = {
  gatewayPaymentId: string;
  returnPath: string;
};

/** Pathname only (no query/hash), for validation. */
function pathnameOnly(internalPath: string): string {
  const q = internalPath.indexOf("?");
  const h = internalPath.indexOf("#");
  let end = internalPath.length;
  if (q !== -1) end = Math.min(end, q);
  if (h !== -1) end = Math.min(end, h);
  return internalPath.slice(0, end);
}

/**
 * Allow only internal relative paths (defense in depth; backend also validates).
 * Rejects open redirects and payment result loops.
 */
export function isSafeInternalPath(internalPath: string): boolean {
  if (!internalPath || internalPath.length > MAX_PATH_LENGTH) return false;
  const trimmed = internalPath.trim();
  if (!trimmed.startsWith("/")) return false;
  if (trimmed.startsWith("//")) return false;
  const path = pathnameOnly(trimmed);
  if (!path.startsWith("/")) return false;
  if (path.includes("..")) return false;
  if (path.includes("\\")) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes("javascript:") ||
    lower.includes("data:") ||
    lower.includes("vbscript:")
  ) {
    return false;
  }
  if (
    /^\/payment\/(success|failure|declined|cancelled)(\/|\?|$)/i.test(path)
  ) {
    return false;
  }
  return true;
}

/**
 * Normalize values for `return_path` (gateway create + storage): never send origin/protocol.
 * Accepts pathname+search+hash or strips them from http(s) URLs; then applies isSafeInternalPath.
 */
export function toInternalReturnPathForGateway(
  raw: string | null | undefined,
): string | null {
  if (raw == null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  let candidate = trimmed;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      candidate = `${u.pathname}${u.search}${u.hash}`;
    } catch {
      return null;
    }
  } else if (trimmed.startsWith("//")) {
    return null;
  }

  return isSafeInternalPath(candidate) ? candidate : null;
}

/**
 * Current page as internal path for gateway `return_path` (pathname + search + hash only).
 * Uses the URL API so we never derive `return_path` from a raw href string sent to the API.
 */
export function buildReturnPathForGatewayRequest(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const u = new URL(window.location.href);
    return toInternalReturnPathForGateway(
      `${u.pathname}${u.search}${u.hash}`,
    );
  } catch {
    return null;
  }
}

/**
 * After POST /user/dashboard/payment/gateway succeeds, persist id + normalized path
 * for the tab that lands on /payment/success|declined|cancelled (localStorage = cross-tab).
 */
export function persistGatewayMetaFromGatewayResponse(
  data: Record<string, unknown> | null | undefined,
  clientReturnPathFallback: string | null,
): void {
  if (typeof window === "undefined") return;
  const idRaw =
    data?.gateway_payment_id ?? data?.gatewayPaymentId ?? data?.gateway_payment_uuid;
  if (idRaw == null || String(idRaw).trim() === "") return;

  let path = "";
  const rp = data?.return_path ?? data?.returnPath;
  if (typeof rp === "string" && rp.trim() !== "") {
    path = toInternalReturnPathForGateway(rp) ?? "";
  }
  if (!path && clientReturnPathFallback) {
    path = toInternalReturnPathForGateway(clientReturnPathFallback) ?? "";
  }

  try {
    window.localStorage.setItem(
      GATEWAY_META_KEY,
      JSON.stringify({
        gatewayPaymentId: String(idRaw),
        returnPath: path,
      } satisfies StoredGatewayPaymentMeta),
    );
  } catch {
    // ignore
  }
}

export function savePaymentReturnMeta(meta: StoredGatewayPaymentMeta): boolean {
  if (typeof window === "undefined") return false;
  if (!meta.gatewayPaymentId?.trim()) return false;
  let returnPath = meta.returnPath ?? "";
  if (returnPath) {
    const n = toInternalReturnPathForGateway(returnPath);
    if (!n) return false;
    returnPath = n;
  }
  try {
    window.localStorage.setItem(
      GATEWAY_META_KEY,
      JSON.stringify({
        gatewayPaymentId: meta.gatewayPaymentId,
        returnPath,
      } satisfies StoredGatewayPaymentMeta),
    );
    return true;
  } catch {
    return false;
  }
}

export function getPaymentReturnMeta(): StoredGatewayPaymentMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(GATEWAY_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredGatewayPaymentMeta;
    if (!parsed?.gatewayPaymentId) return null;
    if (parsed.returnPath) {
      const n = toInternalReturnPathForGateway(parsed.returnPath);
      if (!n) return null;
      return { ...parsed, returnPath: n };
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPaymentReturnMeta(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GATEWAY_META_KEY);
  } catch {
    // ignore
  }
}

export function clearPaymentReturnUrl(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PAYMENT_RETURN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Legacy helper: store only a same-origin internal path (never pass arbitrary external URLs). */
export function savePaymentReturnUrl(hrefOrPath: string): void {
  if (typeof window === "undefined") return;
  try {
    let toNormalize = hrefOrPath;
    if (/^https?:\/\//i.test(hrefOrPath)) {
      const u = new URL(hrefOrPath);
      if (u.origin !== window.location.origin) return;
      toNormalize = `${u.pathname}${u.search}${u.hash}`;
    }
    const internal = toInternalReturnPathForGateway(toNormalize);
    if (!internal) return;
    window.localStorage.setItem(PAYMENT_RETURN_STORAGE_KEY, internal);
  } catch {
    // ignore
  }
}

/** Clear meta + legacy return URL after a successful manual navigation. */
export function clearAllPaymentNavigationState(): void {
  clearPaymentReturnMeta();
  clearPaymentReturnUrl();
}

/**
 * Read stored return path if still valid. Supports legacy full absolute URL values.
 */
export function getPaymentReturnUrl(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PAYMENT_RETURN_STORAGE_KEY);
    if (!raw || raw.length > MAX_PATH_LENGTH) return null;

    if (/^https?:\/\//i.test(raw)) {
      const u = new URL(raw);
      if (u.origin !== window.location.origin) return null;
      return toInternalReturnPathForGateway(
        `${u.pathname}${u.search}${u.hash}`,
      );
    }

    return toInternalReturnPathForGateway(raw);
  } catch {
    return null;
  }
}

export type AppendPaymentStatusVariant =
  | { type: "success" }
  | { type: "failed"; failureType: "cancelled" | "declined" }
  | { type: "failed_true" }
  | { type: "cancelled_query" };

/** Safe to mirror into query string (UUID / opaque gateway id). */
export function isSafeGatewayPaymentQueryParam(id: string): boolean {
  const s = id.trim();
  if (!s || s.length > 128) return false;
  return /^[0-9a-fA-F-]{36}$/.test(s) || /^[a-zA-Z0-9_-]{8,128}$/.test(s);
}

export type AppendPaymentStatusOptions = {
  /** Preserved on return so the app can poll webhook completion via GET .../gateway/{id} */
  gatewayPaymentId?: string | null;
};

/**
 * Append query flags for usePaymentSuccess / usePaymentFailure / usePaymentCancelled.
 */
export function appendPaymentStatus(
  internalPath: string,
  variant: AppendPaymentStatusVariant,
  options?: AppendPaymentStatusOptions | null,
): string {
  const base =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost";
  try {
    const path = internalPath.startsWith("/") ? internalPath : `/${internalPath}`;
    const u = new URL(path, base);
    if (variant.type === "success") {
      u.searchParams.set("payment_success", "true");
    } else if (variant.type === "failed") {
      u.searchParams.set("payment_failed", variant.failureType);
    } else if (variant.type === "failed_true") {
      u.searchParams.set("payment_failed", "true");
    } else {
      u.searchParams.set("payment_cancelled", "true");
    }
    const gid = options?.gatewayPaymentId?.trim();
    if (gid && isSafeGatewayPaymentQueryParam(gid)) {
      u.searchParams.set("gateway_payment_id", gid);
    }
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return internalPath;
  }
}
