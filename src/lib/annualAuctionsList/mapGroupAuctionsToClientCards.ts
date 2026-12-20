import type { GroupAuction } from "@/actions/group-auctions";
import { getTranslations } from "next-intl/server";
import type { AnnualAuctionCard } from "@/components/annaulMazad/AnnualAuctionCardItem";

function toIsoDateTime(value?: string | null): string | null {
  if (!value) return null;
  const v = String(value).trim();
  if (!v) return null;
  if (v.includes("T")) return v;

  const m = v.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})(?::(\d{2}))?$/);
  if (m) {
    const datePart = m[1];
    const timePart = m[2];
    const seconds = m[3] ?? "00";
    return `${datePart}T${timePart}:${seconds}`;
  }

  return v;
}

function getAuctionStartValue(auction: GroupAuction): string | null {
  return toIsoDateTime(
    auction.auction_start_datetime ?? auction.auction_start_date,
  );
}

function getAuctionEndValue(auction: GroupAuction): string | null {
  return toIsoDateTime(
    auction.auction_end_datetime ?? auction.auction_end_date,
  );
}

function parseDateSafe(value?: string | null): Date | null {
  const iso = toIsoDateTime(value);
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getDurationEndValue(auction: GroupAuction): string | null {
  const maxAllowedDays = Number((auction as any).max_allowed_day ?? 0);
  if (!Number.isFinite(maxAllowedDays) || maxAllowedDays <= 0) return null;

  const start = parseDateSafe(getAuctionStartValue(auction));
  if (!start) return null;

  const end = new Date(start);
  end.setDate(end.getDate() + maxAllowedDays);
  return end.toISOString();
}

function getLocalizedTitle(title: string, locale: string): string {
  try {
    const parsed = JSON.parse(title) as Record<string, unknown>;
    const raw = parsed[locale] ?? parsed["en"] ?? title;
    if (typeof raw === "string") return raw;
    if (raw == null) return title;
    return String(raw);
  } catch {
    return title;
  }
}

/**
 * Maps API group auctions to client card props (server-side, with i18n).
 */
export async function mapGroupAuctionsToAnnualListCards(
  auctions: GroupAuction[],
  locale: string,
): Promise<AnnualAuctionCard[]> {
  const tList = await getTranslations({
    locale,
    namespace: "ANNUAL_AUCTIONS_LIST_PAGE",
  });
  const b = await getTranslations({ locale, namespace: "buttons" });
  const badge = await getTranslations({ locale, namespace: "badges" });

  const now = new Date();

  const getAuctionDate = (auction: GroupAuction): string | null => {
    if (auction.auction_type === "private") {
      return getAuctionStartValue(auction);
    }

    if (auction.auction_type === "public" && auction.auction_state === "live") {
      return getAuctionEndValue(auction);
    }

    if (auction.availability_status === "available_for_sellers") {
      const subStart = auction.subscription_start_date
        ? new Date(auction.subscription_start_date)
        : null;
      const subEnd = auction.subscription_end_date
        ? new Date(auction.subscription_end_date)
        : null;

      if (subStart && now < subStart) {
        return auction.subscription_start_date;
      }

      if (subEnd) {
        return auction.subscription_end_date;
      }
    } else if (auction.availability_status === "available_for_buyers") {
      const start = parseDateSafe(getAuctionStartValue(auction));
      const end = parseDateSafe(getAuctionEndValue(auction));

      if (start && now < start) {
        return getAuctionStartValue(auction);
      }

      if (end) {
        return getAuctionEndValue(auction);
      }
    }

    return null;
  };

  const getCountdownDate = (auction: GroupAuction): string | null => {
    const badgeKey =
      auction.auction_state === "ended" ? "closed" : auction.auction_state;
    const startValue = getAuctionStartValue(auction);
    const endValue =
      getAuctionEndValue(auction) ?? getDurationEndValue(auction);
    const subStartValue = toIsoDateTime(
      auction.subscription_start_datetime ?? auction.subscription_start_date,
    );
    const subEndValue = toIsoDateTime(
      auction.subscription_end_datetime ?? auction.subscription_end_date,
    );

    if (auction.auction_type === "private") {
      if (badgeKey === "upcoming") return startValue;
      if (badgeKey === "live") return endValue ?? startValue;
      return endValue;
    }

    if (badgeKey === "closed") {
      return endValue ?? startValue ?? subEndValue ?? subStartValue;
    }

    if (badgeKey === "live") {
      return endValue ?? startValue ?? subEndValue ?? subStartValue;
    }

    if (auction.availability_status === "available_for_sellers") {
      const subStart = parseDateSafe(subStartValue);
      const subEnd = parseDateSafe(subEndValue);
      const start = parseDateSafe(startValue);
      const end = parseDateSafe(endValue);

      if (subStart && now < subStart) return subStartValue;
      if (subEnd && now < subEnd) return subEndValue;
      if (start && now < start) return startValue;
      if (end && now < end) return endValue;

      return endValue ?? startValue ?? subEndValue ?? subStartValue;
    }

    if (auction.availability_status === "available_for_buyers") {
      const start = parseDateSafe(startValue);
      const end = parseDateSafe(endValue);

      if (start && now < start) return startValue;
      if (end && now < end) return endValue;
      return endValue;
    }

    return endValue ?? startValue;
  };

  const getCountdownTitle = (auction: GroupAuction): string | null => {
    const badgeKey =
      auction.auction_state === "ended" ? "closed" : auction.auction_state;

    if (auction.auction_type === "private") {
      const start = parseDateSafe(getAuctionStartValue(auction));
      if (start && now < start) {
        return tList("countdown.auction_start");
      }
      return tList("countdown.auction_end");
    }

    if (badgeKey === "live") {
      return tList("countdown.auction_end");
    }

    if (badgeKey === "closed") {
      return tList("countdown.auction_end");
    }

    if (auction.availability_status === "available_for_sellers") {
      const subStart = parseDateSafe(
        toIsoDateTime(
          auction.subscription_start_datetime ??
            auction.subscription_start_date,
        ),
      );
      const subEnd = parseDateSafe(
        toIsoDateTime(
          auction.subscription_end_datetime ?? auction.subscription_end_date,
        ),
      );
      const start = parseDateSafe(getAuctionStartValue(auction));

      if (subStart && now < subStart) {
        return tList("countdown.sellers_start");
      }

      if (subEnd && now < subEnd) {
        return tList("countdown.sellers_end");
      }

      if (start && now < start) {
        return tList("countdown.auction_start");
      }

      return tList("countdown.sellers_end");
    }

    if (auction.availability_status === "available_for_buyers") {
      const start = parseDateSafe(getAuctionStartValue(auction));
      const end = parseDateSafe(
        getAuctionEndValue(auction) ?? getDurationEndValue(auction),
      );

      if (start && now < start) {
        return tList("countdown.auction_start");
      }

      if (start && end && now > start) {
        return tList("countdown.auction_end");
      }
    }

    return null;
  };

  const cards = auctions.map((auction) => {
    const badgeKey =
      auction.auction_state === "ended" ? "closed" : auction.auction_state;

    const animalType: "camel" = "camel";
    const isCamel = true;

    const imgUrl = "https://source.unsplash.com/400x300/?camel";

    const typeLabel = tList("animal.camel");

    const auctionTypeLabel =
      auction.auction_type === "public"
        ? tList("auction_type.public")
        : tList("auction_type.private");

    const locationLabel = `${auction.country} - ${auction.state}`;

    const camelsCount = Number(
      (auction as any).total_participating_camels ??
        auction.total_participating_animals ??
        "0",
    );

    const statusLabel =
      auction.availability_status === "available_for_sellers"
        ? tList("availability.available_for_sellers")
        : auction.availability_status === "available_for_buyers"
          ? tList("availability.available_for_buyers")
          : tList("availability.other", {
              value: (auction.availability_status ?? "").toString(),
            });

    const isUpcomingBuyers =
      badgeKey === "upcoming" &&
      auction.availability_status === "available_for_buyers";

    const link =
      badgeKey === "live"
        ? `/annual-auctions/${auction.id}/live`
        : badgeKey === "closed"
          ? `/annual-auctions/${auction.id}/results`
          : `/annual-auctions/${auction.id}`;

    const btnKey =
      badgeKey === "live"
        ? "enterAuction"
        : isUpcomingBuyers
          ? "view_details"
          : badgeKey === "upcoming"
            ? "register"
            : "results";
    const date = getAuctionDate(auction);
    const countdownDate =
      getCountdownDate(auction) ??
      getAuctionEndValue(auction) ??
      getDurationEndValue(auction) ??
      getAuctionStartValue(auction) ??
      new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const countdownLabel =
      getCountdownTitle(auction) ?? tList("countdown.auction_end");

    return {
      id: auction.id,
      title: getLocalizedTitle(auction.title, locale),
      badgeKey,
      imgUrl,
      typeLabel,
      animalType,
      auctionTypeLabel,
      sponsor: auction.sponsor,
      camelsCount,
      locationLabel,
      date,
      countdownDate,
      countdownLabel,
      statusLabel,
      link,
      btnKey,
    };
  });

  return cards.map((card) => ({
    id: card.id,
    title: card.title,
    badge: badge(card.badgeKey),
    badgeColor: card.badgeKey,
    img: card.imgUrl,
    type: card.typeLabel,
    animalType: card.animalType,
    auctionType: card.auctionTypeLabel,
    sponsor: card.sponsor,
    camels: card.camelsCount,
    location: card.locationLabel,
    date: card.date,
    countdownDate: card.countdownDate,
    countdownLabel: card.countdownLabel,
    status: card.statusLabel,
    link: card.link,
    btn: b(card.btnKey),
  }));
}
