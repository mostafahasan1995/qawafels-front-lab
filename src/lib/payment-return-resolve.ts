"use client";

import { fetchGatewayPaymentReturnPath } from "@/actions/payment";
import {
  appendPaymentStatus,
  clearAllPaymentNavigationState,
  getPaymentReturnMeta,
  getPaymentReturnUrl,
  isSafeInternalPath,
  type AppendPaymentStatusVariant,
  type AppendPaymentStatusOptions,
} from "@/lib/payment-return";

/**
 * Resolve where to send the user after they click through a payment result page.
 * Order: stored meta returnPath → gateway_payment_id (stored or URL) + GET metadata → legacy URL.
 * gateway_payment_id in the URL is the backend fallback when storage was cleared (e.g. new tab).
 */
export async function resolvePaymentReturnPathClient(
  gatewayPaymentIdFromUrl: string | null | undefined,
): Promise<string | null> {
  const meta = getPaymentReturnMeta();
  if (meta?.returnPath && isSafeInternalPath(meta.returnPath)) {
    return meta.returnPath;
  }

  // Prefer id from the result-page URL when present; else stored id from the tab that started checkout.
  const id =
    (gatewayPaymentIdFromUrl?.trim() && gatewayPaymentIdFromUrl.trim()) ||
    (meta?.gatewayPaymentId?.trim() && meta.gatewayPaymentId) ||
    null;

  if (id) {
    const fromApi = await fetchGatewayPaymentReturnPath(id);
    if (fromApi && isSafeInternalPath(fromApi)) return fromApi;
  }

  const legacy = getPaymentReturnUrl();
  if (legacy && isSafeInternalPath(legacy)) return legacy;

  return null;
}

export async function navigateAfterPaymentResult(
  router: { replace: (href: string) => void },
  opts: {
    gatewayPaymentIdFromUrl?: string | null;
    appendStatus: AppendPaymentStatusVariant;
    fallbackHomeUrl: string;
    fallbackDashboardUrl: string;
  },
): Promise<void> {
  const target = await resolvePaymentReturnPathClient(
    opts.gatewayPaymentIdFromUrl ?? undefined,
  );
  // Second validation: resolver output must still be a relative in-app path (defense in depth).
  if (target && isSafeInternalPath(target)) {
    const gid =
      opts.gatewayPaymentIdFromUrl?.trim() ||
      getPaymentReturnMeta()?.gatewayPaymentId?.trim() ||
      null;
    const appendOpts: AppendPaymentStatusOptions | undefined = gid
      ? { gatewayPaymentId: gid }
      : undefined;
    const next = appendPaymentStatus(target, opts.appendStatus, appendOpts);
    clearAllPaymentNavigationState();
    router.replace(next);
    return;
  }
  const home = opts.fallbackHomeUrl?.trim() || "/";
  clearAllPaymentNavigationState();
  if (home && home !== "") {
    router.replace(home);
    return;
  }
  router.replace(opts.fallbackDashboardUrl?.trim() || "/");
}
