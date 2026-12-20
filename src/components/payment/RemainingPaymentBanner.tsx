"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Timer } from "lucide-react";
import {
  useMyPurchases,
  useRemainingPaymentCountdown,
} from "@/lib/clientQueries";

const HOUR = 3600;

/** Hours:minutes left, e.g. "48:20"; minutes round up so 0:00 means time is up. */
export function formatCountdown(totalSeconds: number) {
  const totalMinutes = Math.ceil(Math.max(0, totalSeconds) / 60);
  return `${Math.floor(totalMinutes / 60)}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

/** True when `purchase` is the market transaction the countdown is about. */
export function isPaymentDueFor(purchase: any, dueId: string | null) {
  if (!dueId || !purchase) return false;
  return (
    String(purchase.market_transaction_id || purchase.id) === dueId ||
    String(purchase.id) === dueId
  );
}

/**
 * Seconds the buyer has left to pay the remaining amount, ticking every
 * second from the last API answer. When it runs out the purchases and the
 * countdown are reloaded, since the backend may have changed the purchase.
 */
export function useRemainingPaymentTimer() {
  const queryClient = useQueryClient();
  const { data, dataUpdatedAt } = useRemainingPaymentCountdown();
  const id = data?.id ?? null;
  const seconds = data?.seconds ?? 0;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!id || seconds <= 0) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [id, seconds, dataUpdatedAt]);

  const secondsLeft =
    id && seconds > 0
      ? Math.min(
          seconds,
          Math.max(0, Math.ceil((dataUpdatedAt + seconds * 1000 - now) / 1000)),
        )
      : 0;

  const expiredId = useRef<string | null>(null);
  useEffect(() => {
    if (!id || seconds <= 0 || secondsLeft > 0 || expiredId.current === id) {
      return;
    }
    expiredId.current = id;
    void queryClient.invalidateQueries({ queryKey: ["my-purchases"] });
    void queryClient.invalidateQueries({
      queryKey: ["remaining-payment-countdown"],
    });
  }, [id, seconds, secondsLeft, queryClient]);

  return { id, secondsLeft };
}

/** "⏱ 48:20" while a payment is due, nothing otherwise. */
export function RemainingPaymentCountdownText({
  className,
}: {
  className?: string;
}) {
  const { secondsLeft } = useRemainingPaymentTimer();
  if (secondsLeft <= 0) return null;
  return (
    <span dir="ltr" className={className}>
      ⏱ {formatCountdown(secondsLeft)}
    </span>
  );
}

/** Colours by time left: beige over 48 h, yellow over 24 h, red after that. */
function urgencyStyles(secondsLeft: number) {
  if (secondsLeft > 48 * HOUR) {
    return {
      box: "border-[#e9cfa8] bg-[#fdf5e8]",
      pill: "border-[#c9a57c] bg-[#ecd6b8] text-[#442518]",
      button: "bg-[#442518] text-white",
    };
  }
  if (secondsLeft > 24 * HOUR) {
    return {
      box: "border-[#f3dc8a] bg-[#fdf6d8]",
      pill: "border-[#e8c45a] bg-[#f9e7a3] text-[#7a5a00]",
      button: "bg-[#f0c534] text-white",
    };
  }
  return {
    box: "border-[#f3b1a7] bg-[#fde4df]",
    pill: "border-[#ec8f82] bg-[#f8c6bd] text-[#c0392b]",
    button: "bg-[#e65a45] text-white",
  };
}

/**
 * Reminds the buyer to finish paying a purchase before the deadline
 * (GET /user/dashboard/market-transaction/remaining-payment-countdown).
 * A click opens the payment (`onPay`), switches to the purchases tab
 * (`onOpenPurchases`) or, by default, goes to the dashboard purchases tab.
 */
export default function RemainingPaymentBanner({
  onPay,
  onOpenPurchases,
  className,
}: {
  onPay?: (purchase: any) => void;
  onOpenPurchases?: () => void;
  className?: string;
}) {
  const t = useTranslations("DASHBOARD.PURCHASES.remaining_payment");
  const locale = useLocale();
  const router = useRouter();
  const { id, secondsLeft } = useRemainingPaymentTimer();
  const active = secondsLeft > 0;
  const { data } = useMyPurchases({ perPage: 100, enabled: active });

  if (!active) return null;

  const purchase = (data?.pages.flatMap((page) => page.data) ?? []).find(
    (p: any) => isPaymentDueFor(p, id),
  );
  const type = String(purchase?.type || purchase?.tag || "")
    .trim()
    .toLowerCase();
  const isAuction = type === "auction" || type === "مزاد";
  const styles = urgencyStyles(secondsLeft);
  const Arrow = locale === "ar" ? ChevronLeft : ChevronRight;

  const handleClick = () => {
    if (purchase && onPay) onPay(purchase);
    else if (onOpenPurchases) onOpenPurchases();
    else router.push(`/${locale}/dashboard?tab=buyers`);
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-start transition hover:shadow-md ${styles.box}`}
      >
        <span className="min-w-0 space-y-0.5">
          <span className="block text-[11px] text-slate-500">
            {isAuction ? t("auction_won") : t("purchase_due")}
          </span>
          <span className="block text-sm font-bold text-slate-900">
            {t("complete_within")}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span
            className={`flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-bold ${styles.pill}`}
          >
            <Timer className="h-4 w-4" />
            <span dir="ltr" className="tabular-nums">
              {formatCountdown(secondsLeft)}
            </span>
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full ${styles.button}`}
          >
            <Arrow className="h-4 w-4" />
          </span>
        </span>
      </button>
    </div>
  );
}
