"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAppToast } from "@/app/[lang]/providers";

interface UsePaymentCancelledOptions {
  onCancelled?: () => void;
  message?: string;
}

/** Handles `payment_cancelled=true` from manual return after Telr cancel (deduped like success/failure). */
export function usePaymentCancelled(options: UsePaymentCancelledOptions = {}) {
  const { onCancelled, message } = options;

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const tToast = useTranslations("TOAST");
  const toast = useAppToast();
  const [paymentCancelled, setPaymentCancelled] = useState(false);
  const handledRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isCancelled = searchParams.get("payment_cancelled") === "true";
    const alreadyHandled =
      sessionStorage.getItem("payment_cancelled_handled") === "true";

    if (!isCancelled || alreadyHandled || handledRef.current) {
      return;
    }

    handledRef.current = true;
    sessionStorage.setItem("payment_cancelled_handled", "true");

    setPaymentCancelled(true);

    toast.error(message || tToast("payment_cancelled"));

    if (onCancelled) {
      onCancelled();
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete("payment_cancelled");
    params.delete("gateway_payment_id");
    const cleanUrl = params.toString() ? `${pathname}?${params}` : pathname;

    setTimeout(() => {
      sessionStorage.removeItem("payment_cancelled_handled");
      window.location.replace(cleanUrl);
    }, 1500);
  }, [searchParams, onCancelled, message, tToast, toast, pathname]);

  return { paymentCancelled };
}
