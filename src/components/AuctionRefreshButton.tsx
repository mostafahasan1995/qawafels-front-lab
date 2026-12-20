"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { RotateCw } from "lucide-react";

/**
 * Reloads the auction page so the price, bids and timer are fetched again and
 * the realtime connection is re-established. The client pages copy the server
 * data into local state once, so a soft router.refresh() would not update them.
 * Also the only way to refresh inside the installed app (PWA), which has no
 * browser refresh button.
 */
export default function AuctionRefreshButton({
  className = "",
}: {
  className?: string;
}) {
  const isAr = (useLocale() || "ar").startsWith("ar");
  const [refreshing, setRefreshing] = useState(false);
  const label = isAr ? "تحديث المزاد" : "Refresh auction";

  return (
    <button
      type="button"
      onClick={() => {
        if (refreshing) return;
        setRefreshing(true);
        window.location.reload();
      }}
      disabled={refreshing}
      title={label}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold transition-colors disabled:opacity-60 ${className}`}
    >
      <RotateCw
        className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
        aria-hidden
      />
      <span>{label}</span>
    </button>
  );
}
