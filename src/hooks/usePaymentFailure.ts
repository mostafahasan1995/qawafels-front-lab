"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAppToast } from "@/app/[lang]/providers";

interface UsePaymentFailureOptions {
  onFailure?: (type: "cancelled" | "declined") => void;
  cancelledMessage?: string;
  declinedMessage?: string;
}

export function usePaymentFailure(options: UsePaymentFailureOptions = {}) {
  const { onFailure, cancelledMessage, declinedMessage } = options;

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const tToast = useTranslations("TOAST");
  const toast = useAppToast();
  const [paymentFailed, setPaymentFailed] = useState(false);
  const [failureType, setFailureType] = useState<
    "cancelled" | "declined" | null
  >(null);
  const handledRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const failedParam = searchParams.get("payment_failed");
    const isFailed =
      failedParam === "cancelled" ||
      failedParam === "declined" ||
      failedParam === "true";

    const alreadyHandled =
      sessionStorage.getItem("payment_failure_handled") === "true";

    if (!isFailed || alreadyHandled || handledRef.current) {
      return;
    }

    // منع التكرار فوراً
    handledRef.current = true;
    sessionStorage.setItem("payment_failure_handled", "true");

    const type =
      failedParam === "true"
        ? ("declined" as const)
        : (failedParam as "cancelled" | "declined");
    setPaymentFailed(true);
    setFailureType(type);

    let defaultMsg: string;
    if (type === "declined") {
      defaultMsg = tToast("payment_declined");
    } else {
      defaultMsg = tToast("payment_cancelled");
    }

    const customMsg = type === "declined" ? declinedMessage : cancelledMessage;
    toast.error(customMsg || defaultMsg);

    // Call onFailure callback
    if (onFailure) {
      onFailure(type);
    }

    // بناء URL نظيف بدون payment_failed
    const params = new URLSearchParams(searchParams.toString());
    params.delete("payment_failed");
    params.delete("gateway_payment_id");
    const cleanUrl = params.toString() ? `${pathname}?${params}` : pathname;

    // إعادة التوجيه إلى URL النظيف بعد تأخير قصير لإظهار التوست
    setTimeout(() => {
      sessionStorage.removeItem("payment_failure_handled");
      window.location.replace(cleanUrl);
    }, 1500);
  }, [
    searchParams,
    onFailure,
    cancelledMessage,
    declinedMessage,
    tToast,
    toast,
    pathname,
  ]);

  return { paymentFailed, failureType };
}
