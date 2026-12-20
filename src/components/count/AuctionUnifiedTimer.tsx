"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { AlarmClock } from "lucide-react";

type AuctionUnifiedTimerProps = {
  targetDate: string | number | Date | null | undefined;
  label?: string | null;
  /** `pill` is the compact red badge used on auction cards, matching the dashboard. */
  variant?: "overlay" | "surface" | "pill";
  compact?: boolean;
  tone?: "upcoming" | "active";
  expiredText?: string;
  className?: string;
};

type TimerParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function parseTargetMs(raw: string | number | Date | null | undefined): number | null {
  if (!raw) return null;
  if (raw instanceof Date) {
    const ms = raw.getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return null;
    return raw > 1e12 ? raw : raw * 1000;
  }

  let s = String(raw).trim();
  if (!s) return null;

  if (/^\d+$/.test(s)) {
    const n = Number(s);
    if (!Number.isFinite(n)) return null;
    return s.length <= 10 ? n * 1000 : n;
  }

  s = s.replace(/^([0-9]{4})[:\/-]([0-9]{2})[:\/-]([0-9]{2})/, "$1-$2-$3");
  const normalized = s.includes("T") ? s : s.replace(" ", "T");
  const ms = new Date(normalized).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export default function AuctionUnifiedTimer({
  targetDate,
  label,
  variant = "surface",
  compact = false,
  tone,
  expiredText,
  className = "",
}: AuctionUnifiedTimerProps) {
  const tCountdown = useTranslations("COUNTDOWN");
  const [parts, setParts] = useState<TimerParts | null>(null);
  const [isExpired, setIsExpired] = useState(false);

  const targetMs = useMemo(() => parseTargetMs(targetDate), [targetDate]);

  useEffect(() => {
    if (!targetMs) {
      setParts(null);
      setIsExpired(false);
      return;
    }

    const update = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setIsExpired(true);
        setParts({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      setIsExpired(false);
      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setParts({
        days,
        hours,
        minutes,
        seconds,
      });
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetMs]);

  if (!targetMs) return null;

  if (variant === "pill") {
    const units = [
      { key: "days", value: parts?.days ?? 0 },
      { key: "hours", value: parts?.hours ?? 0 },
      { key: "minutes", value: parts?.minutes ?? 0 },
      { key: "seconds", value: parts?.seconds ?? 0 },
    ];
    const upcoming = tone === "upcoming";
    return (
      <div role="timer" className={`w-full rounded-xl border p-2 shadow-sm backdrop-blur-md ${upcoming ? "border-orange-200 bg-orange-50/95 text-orange-800" : "border-red-200 bg-red-50/95 text-red-800"} ${className}`}>
        <div className="mb-1.5 flex items-center justify-center gap-1.5 text-[10px] font-semibold">
          <AlarmClock className="h-3 w-3" aria-hidden />
          {isExpired ? expiredText || tCountdown("expired") : label}
        </div>
        {!isExpired && <div className="grid grid-cols-4 gap-1.5">
          {units.map(({key, value}) => <div key={key} className="flex min-w-0 flex-col items-center rounded-lg border border-current/10 bg-white px-1 py-1.5">
            <span dir="ltr" className="text-base font-bold leading-none tabular-nums">{String(value).padStart(2, "0")}</span>
            <span className="mt-1 text-[9px] leading-none">{tCountdown(key)}</span>
          </div>)}
        </div>}
      </div>
    );
  }

  const isOverlay = variant === "overlay";
  const surfaceColors = tone === "upcoming"
    ? {
        wrapper: "border-orange-200 bg-orange-50/80",
        label: "text-orange-800",
        dot: "bg-orange-500",
        unit: "border-orange-200 shadow-[0_2px_8px_rgba(234,88,12,0.10)]",
        unitLabel: "text-orange-700",
        value: "text-orange-800",
      }
    : tone === "active"
      ? {
          wrapper: "border-red-200 bg-red-50/80",
          label: "text-red-800",
          dot: "bg-red-500",
          unit: "border-red-200 shadow-[0_2px_8px_rgba(220,38,38,0.10)]",
          unitLabel: "text-red-700",
          value: "text-red-800",
        }
      : {
          wrapper: "border-slate-200 bg-slate-50/80",
          label: "text-[#442518]",
          dot: "bg-[#442518]",
          unit: "border-[#d4e0d9] shadow-[0_2px_8px_rgba(15,81,50,0.10)]",
          unitLabel: "text-[#442518]/75",
          value: "text-[#442518]",
        };

  const wrapperClass = isOverlay
    ? "w-full min-w-0 rounded-xl bg-black/40 backdrop-blur-[1px] px-2 py-2"
    : `w-full min-w-0 rounded-xl border ${surfaceColors.wrapper} transition-colors duration-300 motion-reduce:transition-none ${
        compact ? "px-2 py-2" : "px-3 py-2.5"
      }`;

  const labelClass = isOverlay
    ? "text-white text-[11px]"
    : `${compact ? "text-[11px]" : "text-xs"} ${surfaceColors.label}`;

  const units = [
    { key: "d", value: parts?.days ?? 0, label: tCountdown("days") },
    { key: "h", value: parts?.hours ?? 0, label: tCountdown("hours") },
    { key: "m", value: parts?.minutes ?? 0, label: tCountdown("minutes") },
    { key: "s", value: parts?.seconds ?? 0, label: tCountdown("seconds") },
  ];

  return (
    <div className={`${wrapperClass} ${className}`}>
      <div
        className={`${
          isOverlay
            ? "flex items-center justify-between gap-2"
            : compact
              ? "space-y-1.5"
              : "space-y-2"
        }`}
      >
        {label ? (
          <span
            className={`inline-flex items-center gap-1 px-1.5 font-semibold whitespace-nowrap ${labelClass} ${
              isOverlay ? "" : "justify-center w-full"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                isOverlay ? "bg-white/80" : surfaceColors.dot
              }`}
            />
            {label}
          </span>
        ) : (
          <span />
        )}

        {isExpired ? (
          <span
            className={`rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 ${
              isOverlay ? "" : "inline-flex justify-center w-full"
            }`}
          >
            {expiredText || tCountdown("expired")}
          </span>
        ) : (
          <div
            role="timer"
            className={`grid grid-cols-4 ${compact ? "gap-1.5" : "gap-2"}`}
          >
            {units.map((item) => (
              <div
                key={item.key}
                className={`flex min-w-0 flex-col items-center justify-center rounded-lg border bg-white text-center transition-colors duration-300 motion-reduce:transition-none ${surfaceColors.unit} ${
                  compact ? "gap-1 px-1 py-1.5" : "gap-1.5 px-1.5 py-2"
                }`}
              >
                <span
                  className={`block w-full truncate leading-none font-semibold ${surfaceColors.unitLabel} ${
                    compact ? "text-[10px]" : "text-[11px]"
                  }`}
                >
                  {item.label}
                </span>
                <span
                  className={`block leading-none font-extrabold tabular-nums ${surfaceColors.value} ${
                    compact ? "text-base" : "text-lg sm:text-xl"
                  }`}
                >
                  {String(item.value).padStart(2, "0")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

