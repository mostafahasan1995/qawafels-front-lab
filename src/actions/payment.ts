"use server";

import { fetcher } from "@/utlis/fetcher";
import { BaseAPIResponse } from "@/models/global";
import { toInternalReturnPathForGateway } from "@/lib/payment-return";

export type PaymentMethod = {
  id: string;
  key: "wallet" | "online_payment" | "apple_pay" | string;
  name: string;
  status: boolean;
  media_files?: { logo?: { id: string | null; url: string } };
};

export async function getPaymentMethods(payment_purpose: string) {
  const url = `/user/dashboard/payment-purposes?payment_purpose=${encodeURIComponent(
    payment_purpose,
  )}`;
  const res = await fetcher<BaseAPIResponse<PaymentMethod[]>>(url, {
    method: "GET",
  });
  return res.data;
}

export interface WalletBalances {
  current_balance: string;
  available_balance: string;
  pending_balance: string;
  amount_due: string;
  company_commission: string;
  has_pending_refund?: boolean;
}

export async function getWalletBalances() {
  const res = await fetcher<BaseAPIResponse<WalletBalances>>(
    "/user/dashboard/wallet/balances",
    { method: "GET" },
  );
  return res.data;
}

export async function payWithWallet(params: {
  payment_purpose: string;
  offer_id?: string;
  auction_id?: string;
  single_auction_id?: string;
  /** `group` is an auction room (auction_group); `annual` also requires paddle_type. */
  auction_type?: "normal" | "annual" | "group" | string;
  paddle_subscription_id?: string;
  payment_type?: "full" | "deposit" | string;
  market_transaction_id?: string;
  paddle_type?: "normal" | "premium" | string;
  /** Show "Private" + the paddle number instead of the buyer name in the auction history. */
  hide_name?: boolean;
}) {
  const form = new FormData();
  form.append("payment_purpose", params.payment_purpose);
  form.append("payment_method", "wallet");
  if (params.offer_id) form.append("offer_id", params.offer_id);
  if (params.auction_id) form.append("auction_id", params.auction_id);
  if (params.single_auction_id)
    form.append("single_auction_id", params.single_auction_id);
  if (params.auction_type) form.append("auction_type", params.auction_type);
  if (params.paddle_subscription_id)
    form.append("paddle_subscription_id", params.paddle_subscription_id);
  if (params.payment_type) form.append("payment_type", params.payment_type);
  if (params.market_transaction_id)
    form.append("market_transaction_id", params.market_transaction_id);
  if (params.paddle_type) {
    form.append("paddle_type", params.paddle_type);
    // Laravel validation expects type_paddle for pay_paddle_fee + annual
    form.append("type_paddle", params.paddle_type);
  }
  if (params.hide_name) form.append("hide_name", "1");

  try {
    const res = await fetcher<BaseAPIResponse<boolean>>(
      "/user/dashboard/payment/wallet",
      {
        method: "POST",
        body: form,
      },
    );
    return res;
  } catch (e: any) {
    // fetcher throws on non-2xx; server action throwing causes a 500 in Next.
    // Convert to a normal response shape so clients can handle expected 422s (e.g. "already have an active paddle").
    const status = e?.status || e?.info?.status;
    const backendMsg =
      e?.info?.message ||
      e?.info?.errors ||
      e?.message ||
      "حدث خطأ أثناء تنفيذ الدفع";

    // Log detailed error info for debugging (only in development)
    if (process.env.NODE_ENV === "development" && status >= 500) {
      console.error("🚨 Payment error details:", {
        status,
        message: backendMsg,
        params: {
          payment_purpose: params.payment_purpose,
          auction_id: params.auction_id,
          auction_type: params.auction_type,
          paddle_subscription_id: params.paddle_subscription_id,
        },
        errorInfo: e?.info,
      });
    }

    return {
      success: false,
      message:
        typeof backendMsg === "string"
          ? backendMsg
          : "حدث خطأ أثناء تنفيذ الدفع",
      data: false as any,
      // keep raw details for debugging/clients that need it
      ...(e?.info ? { info: e.info } : {}),
      status: status,
    } as any;
  }
}

export async function payPurchaseRemainingWithWallet(params: {
  market_transaction_id: string;
  payment_type?: string;
}) {
  const form = new FormData();
  form.append("payment_purpose", "pay_remaining_amount");
  form.append("payment_method", "wallet");
  form.append("market_transaction_id", params.market_transaction_id);
  if (params.payment_type) {
    form.append("payment_type", params.payment_type);
  }

  const res = await fetcher<BaseAPIResponse<boolean>>(
    "/user/dashboard/payment/wallet",
    {
      method: "POST",
      body: form,
    },
  );

  return res;
}

export async function changeMarketTransactionStatus(params: {
  id: string;
  status: string;
}) {
  const form = new FormData();
  form.append("status", params.status);

  const url = `/user/dashboard/market-transaction/${encodeURIComponent(
    params.id,
  )}/change-status`;

  const res = await fetcher<BaseAPIResponse<boolean>>(url, {
    method: "POST",
    body: form,
  });

  return res;
}

/**
 * Payment Gateway Response
 * Contains the redirect URL for online payment
 */
export interface GatewayPaymentResponse {
  redirect_url?: string;
  payment_url?: string;
  transaction_id?: string;
  gateway_payment_id?: string;
  return_path?: string;
}

export type GatewayPaymentMetadataData = {
  return_path?: string | null;
  returnPath?: string | null;
  payment_status?: string | null;
  paymentStatus?: string | null;
  status?: string | null;
};

export type GatewayPaymentMetadata = {
  returnPath: string | null;
  paymentStatus: string | null;
};

/**
 * GET /user/payment/gateway/{id} — return path + Telr/webhook status (no finalize from frontend).
 */
export async function fetchGatewayPaymentMetadata(
  gatewayPaymentId: string,
): Promise<GatewayPaymentMetadata> {
  const id = gatewayPaymentId?.trim();
  if (!id) return { returnPath: null, paymentStatus: null };
  try {
    const res = await fetcher<BaseAPIResponse<GatewayPaymentMetadataData>>(
      `/user/payment/gateway/${encodeURIComponent(id)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
    const d = res?.data;
    const rawPath = d?.return_path ?? d?.returnPath;
    const rawStatus =
      d?.payment_status ?? d?.paymentStatus ?? d?.status ?? null;
    const returnPath =
      typeof rawPath === "string" && rawPath.trim()
        ? toInternalReturnPathForGateway(rawPath)
        : null;
    const paymentStatus =
      typeof rawStatus === "string" && rawStatus.trim()
        ? rawStatus.trim()
        : null;
    return { returnPath, paymentStatus };
  } catch {
    return { returnPath: null, paymentStatus: null };
  }
}

/**
 * Fetch normalized return_path for a gateway session (authenticated).
 */
export async function fetchGatewayPaymentReturnPath(
  gatewayPaymentId: string,
): Promise<string | null> {
  const { returnPath } = await fetchGatewayPaymentMetadata(gatewayPaymentId);
  return returnPath;
}

/**
 * Pay with Payment Gateway (online payment)
 * Supports all payment purposes:
 * - publish_offer
 * - publish_auction
 * - publish_single_auction
 * - pay_paddle_fee
 * - buy_offer
 * - pay_remaining_amount
 */
export async function payWithGateway(params: {
  payment_purpose: string;
  offer_id?: string;
  auction_id?: string;
  single_auction_id?: string;
  auction_type?: "normal" | "annual" | string;
  payment_type?: "full" | "deposit" | string;
  market_transaction_id?: string;
  paddle_subscription_id?: string;
  paddle_type?: "normal" | "premium" | string;
  /** Show "Private" + the paddle number instead of the buyer name in the auction history. */
  hide_name?: boolean;
  amount?: number | string;
  payment_method?: "online_payment" | "apple_pay";
  /** Safe internal path for Laravel/Telr return metadata (pathname + optional query/hash). */
  return_path?: string | null;
}) {
  const form = new FormData();
  form.append("payment_purpose", params.payment_purpose);
  form.append("payment_method", params.payment_method ?? "online_payment");

  // Always send a relative path so Laravel never falls back to HTTP Referer (full URL).
  const normalizedReturnPath =
    toInternalReturnPathForGateway(params.return_path) ?? "/";
  form.append("return_path", normalizedReturnPath);

  if (params.offer_id) form.append("offer_id", params.offer_id);
  if (params.auction_id) form.append("auction_id", params.auction_id);
  if (params.single_auction_id)
    form.append("single_auction_id", params.single_auction_id);
  if (params.auction_type) form.append("auction_type", params.auction_type);
  if (params.payment_type) form.append("payment_type", params.payment_type);
  if (params.market_transaction_id)
    form.append("market_transaction_id", params.market_transaction_id);
  if (params.paddle_subscription_id)
    form.append("paddle_subscription_id", params.paddle_subscription_id);
  if (params.paddle_type) {
    form.append("paddle_type", params.paddle_type);
    // Laravel validation expects type_paddle for pay_paddle_fee + annual
    form.append("type_paddle", params.paddle_type);
  }
  if (params.hide_name) form.append("hide_name", "1");
  if (params.amount !== undefined && params.amount !== null) {
    form.append("amount", String(params.amount));
  }

  try {
    const res = await fetcher<BaseAPIResponse<GatewayPaymentResponse>>(
      "/user/dashboard/payment/gateway",
      {
        method: "POST",
        body: form,
        // Avoid sending the browser page URL as Referer to the API (Laravel may treat it like return_path).
        referrerPolicy: "no-referrer",
      },
    );
    return res;
  } catch (e: any) {
    const status = e?.status || e?.info?.status;
    const backendMsg =
      e?.info?.message ||
      e?.info?.errors ||
      e?.message ||
      "حدث خطأ أثناء تنفيذ الدفع بالبطاقة";

    if (process.env.NODE_ENV === "development" && status >= 500) {
      console.error("🚨 Gateway payment error:", {
        status,
        message: backendMsg,
        params,
        errorInfo: e?.info,
      });
    }

    return {
      success: false,
      message:
        typeof backendMsg === "string"
          ? backendMsg
          : "حدث خطأ أثناء تنفيذ الدفع",
      data: null as any,
      ...(e?.info ? { info: e.info } : {}),
      status: status,
    } as any;
  }
}

/**
 * Pay remaining amount with Payment Gateway
 */
export async function payPurchaseRemainingWithGateway(params: {
  market_transaction_id: string;
  payment_type?: string;
  return_path?: string | null;
}) {
  return payWithGateway({
    payment_purpose: "pay_remaining_amount",
    market_transaction_id: params.market_transaction_id,
    payment_type: params.payment_type,
    return_path: params.return_path,
  });
}
