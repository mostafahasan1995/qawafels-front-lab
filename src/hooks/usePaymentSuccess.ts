"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useAppToast } from "@/app/[lang]/providers";
import { fetchGatewayPaymentMetadata } from "@/actions/payment";
import { invalidateAfterGatewayPaymentSettled } from "@/lib/invalidate-after-gateway-payment";
import { isSafeGatewayPaymentQueryParam } from "@/lib/payment-return";

const POLL_INTERVAL_MS = 2000;
const POLL_MAX_MS = 90_000;
/** Telr / backend: authorized / settled (webhook completed). */
const WEBHOOK_COMPLETE_STATUS = "A";

function stripPaymentSuccessParams(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  params.delete("payment_success");
  params.delete("gateway_payment_id");
  const q = params.toString();
  return q ? `${pathname}?${q}` : pathname;
}

interface UsePaymentSuccessOptions {
  onSuccess?: () => void;
  successMessage?: string;
  /** If webhook is slow, shown after poll timeout (still refetches). */
  processingMessage?: string;
}

export function usePaymentSuccess(options: UsePaymentSuccessOptions = {}) {
  const { successMessage, processingMessage } = options;

  const onSuccessRef = useRef(options.onSuccess);
  onSuccessRef.current = options.onSuccess;

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const tToast = useTranslations("TOAST");
  const queryClient = useQueryClient();
  const toast = useAppToast();
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isSuccess = searchParams.get("payment_success") === "true";
    if (!isSuccess) return;

    const gatewayRaw = searchParams.get("gateway_payment_id");
    const pollable =
      Boolean(gatewayRaw) && isSafeGatewayPaymentQueryParam(gatewayRaw!);

    const defaultOk = successMessage || tToast("payment_success");
    const defaultProcessing =
      processingMessage || tToast("payment_finalizing");

    if (pollable) {
      const lockKey = `gw_payment_poll_${gatewayRaw}`;
      try {
        if (sessionStorage.getItem(lockKey) === "1") return;
        sessionStorage.setItem(lockKey, "1");
      } catch {
        return;
      }

      setPaymentSuccess(true);

      void (async () => {
        const started = Date.now();
        const id = gatewayRaw!;

        const done = () => {
          try {
            sessionStorage.removeItem(lockKey);
          } catch {
            // ignore
          }
          const cleanUrl = stripPaymentSuccessParams(
            pathname,
            searchParams.toString(),
          );
          window.location.replace(cleanUrl);
        };

        while (Date.now() - started < POLL_MAX_MS) {
          const { paymentStatus } = await fetchGatewayPaymentMetadata(id);
          if ((paymentStatus || "").toUpperCase() === WEBHOOK_COMPLETE_STATUS) {
            toast.success(defaultOk);
            onSuccessRef.current?.();
            invalidateAfterGatewayPaymentSettled(queryClient);
            done();
            return;
          }
          await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
        }

        toast.info(defaultProcessing);
        onSuccessRef.current?.();
        invalidateAfterGatewayPaymentSettled(queryClient);
        done();
      })();

      return;
    }

    const alreadyHandled = sessionStorage.getItem("payment_handled") === "true";
    if (alreadyHandled) return;

    sessionStorage.setItem("payment_handled", "true");
    setPaymentSuccess(true);

    toast.success(defaultOk);
    onSuccessRef.current?.();

    const cleanUrl = stripPaymentSuccessParams(
      pathname,
      searchParams.toString(),
    );

    setTimeout(() => {
      sessionStorage.removeItem("payment_handled");
      window.location.replace(cleanUrl);
    }, 1500);
  }, [
    searchParams,
    pathname,
    tToast,
    toast,
    queryClient,
    successMessage,
    processingMessage,
  ]);

  return { paymentSuccess };
}
