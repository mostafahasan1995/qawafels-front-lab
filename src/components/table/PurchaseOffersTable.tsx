"use client";

import React, { useState, useCallback, useMemo } from "react";
import { Button, Chip, Tabs, Tab, Spinner } from "@heroui/react";
import { useTranslations, useLocale } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getPurchaseOffers,
  updatePurchaseOffer,
  type PurchaseOffer,
  type PurchaseOffersFilters,
} from "@/actions/purchase-offers";
import Money from "@/components/ui/Money";
import AtayaLoader from "@/components/loaders/AtayaLoader";
import { useAppToast } from "@/app/[lang]/providers";
import { useRouter, useSearchParams } from "next/navigation";

type ActorType = "buyer" | "seller";
type AnimalType = "camel";
type StatusFilter = "all" | "pending" | "accepted" | "rejected" | "cancelled";

/* ──────────────────────────── Icons (inline SVG) ──────────────────────────── */

function IconSearch({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  );
}

function IconCalendar({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  );
}

function IconUser({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );
}

function IconMoney({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function IconCheck({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}

function IconX({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  );
}

function IconTag({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
      />
    </svg>
  );
}

function IconShield({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
      />
    </svg>
  );
}

function IconEmpty({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={0.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
      />
    </svg>
  );
}

/* ──────────────────────────────── Helpers ──────────────────────────────── */

const statusMeta: Record<
  string,
  { dot: string; bg: string; text: string; ring: string }
> = {
  pending: {
    dot: "bg-amber-400",
    bg: "bg-amber-50",
    text: "text-amber-700",
    ring: "ring-amber-200",
  },
  accepted: {
    dot: "bg-emerald-400",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    ring: "ring-emerald-200",
  },
  rejected: {
    dot: "bg-red-400",
    bg: "bg-red-50",
    text: "text-red-700",
    ring: "ring-red-200",
  },
  cancelled: {
    dot: "bg-slate-400",
    bg: "bg-slate-100",
    text: "text-slate-600",
    ring: "ring-slate-200",
  },
};

/* ────────────────────────────── Component ────────────────────────────── */

export default function PurchaseOffersTable({
  actorType: actorTypeProp,
}: {
  actorType?: ActorType;
} = {}) {
  const t = useTranslations("DASHBOARD.PURCHASE_OFFERS");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const toast = useAppToast();
  const isAr = locale === "ar";

  const [actorType, setActorType] = useState<ActorType>(
    actorTypeProp ?? "buyer",
  );
  const [animalType, setAnimalType] = useState<AnimalType>("camel");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");

  // Action modal state
  const [actionModal, setActionModal] = useState<{
    open: boolean;
    offerId: string;
    action: "accepted" | "rejected" | "cancelled";
    currentAmount?: string;
  }>({ open: false, offerId: "", action: "accepted" });
  const [modalAmount, setModalAmount] = useState("");

  const effectiveActorType: ActorType = actorTypeProp ?? actorType;

  const filters: PurchaseOffersFilters = {
    per_page: 100,
    animal_type: animalType,
    actor_type: effectiveActorType,
    ...(statusFilter !== "all" && { status: statusFilter as any }),
    ...(search && { search }),
  };

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["purchase-offers", filters],
    queryFn: () => getPurchaseOffers(filters),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { status: string } }) =>
      updatePurchaseOffer(id, data as any),
    onSuccess: (res) => {
      if (res?.success) {
        toast.success(t("action_success"));
        queryClient.invalidateQueries({ queryKey: ["purchase-offers"] });
      } else {
        toast.error(res?.message || t("action_error"));
      }
    },
    onError: () => {
      toast.error(t("action_error"));
    },
  });

  const offers = data?.data?.data ?? [];

  // Auction ID passed from auction details page to highlight related offers
  const highlightedAuctionId = searchParams.get("auction_id");

  const handleAction = useCallback(
    (
      id: string,
      status: "accepted" | "rejected" | "cancelled",
      fullAmount?: number,
    ) => {
      const payload: any = { status };
      if (fullAmount && fullAmount > 0) payload.full_amount = fullAmount;
      updateMutation.mutate({ id, data: payload });
    },
    [updateMutation],
  );

  /* Counts per-status for badges */
  const statusCounts = useMemo(() => {
    const raw = data?.data?.data ?? [];
    const counts: Record<string, number> = {
      all: raw.length,
      pending: 0,
      accepted: 0,
      rejected: 0,
      cancelled: 0,
    };
    raw.forEach((o: PurchaseOffer) => {
      if (counts[o.status] !== undefined) counts[o.status]++;
    });
    return counts;
  }, [data]);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "pending":
        return { label: t("status.pending"), color: "warning" as const };
      case "accepted":
        return { label: t("status.accepted"), color: "success" as const };
      case "rejected":
        return { label: t("status.rejected"), color: "danger" as const };
      case "cancelled":
        return { label: t("status.cancelled"), color: "default" as const };
      default:
        return { label: status, color: "default" as const };
    }
  };

  const getAnimalTypeLabel = (type: string) => {
    const map: Record<string, string> = isAr
      ? {
          camel: "إبل",
          stable_camel: "إبل (مزاد)",
          camel_group: "مجموعة إبل",
        }
      : {
          camel: "Camel",
          stable_camel: "Camel (auction)",
          camel_group: "Camel Group",
        };
    return map[type] || type;
  };

  const getAnimalInfo = (offer: PurchaseOffer) => {
    const animal: any = offer.animal;
    if (!animal) return { name: "—", image: null };

    const type = animal.type_animal || offer.animal_type;

    // main_image قد تكون object فيها url أو string مباشرة
    const baseImage = animal.main_image?.url ?? animal.main_image ?? null;

    let name: string = "—";
    let extra: string | null = null;

    switch (type) {
      case "camel": {
        // الحقول المتاحة:
        // name, father_name, mother_name, mother_father_name, date_of_birth, main_image
        name = animal.name || "—";
        // يمكن لاحقاً لو حاب نركّب اسم أطول من الأب/الأم
        extra = null;
        break;
      }

      case "stable_camel": {
        // الحقول المتاحة:
        // name, group_order, count_single_auctions, main_image
        // ملاحظة: في المزاد الجماعي، unique_id / group_order يمثلان رقم المجموعة،
        // لذلك نعرض رقم المجموعة في التاج (offer.unique_id) فقط،
        // ونستخدم هنا count_single_auctions كقيمة إضافية إن وُجدت.
        name = animal.name || "—";
        if (animal.count_single_auctions) {
          extra = `(${animal.count_single_auctions})`;
        }
        break;
      }

      case "camel_group": {
        // الحقول المتاحة:
        // title, count, breed, main_image
        name = animal.title || animal.name || "—";
        if (animal.count) {
          extra = `(${animal.count})`;
        }
        break;
      }

      default: {
        name = animal.name || animal.title || "—";
        if (animal.count) {
          extra = `(${animal.count})`;
        } else if (animal.group_order) {
          extra = `#${animal.group_order}`;
        }
      }
    }

    const finalName = extra ? `${name} ${extra}` : name;
    return { name: finalName, image: baseImage };
  };

  const getAuctionUrl = (offer: PurchaseOffer): string | null => {
    const auction = (offer as any).auction || ({} as any);
    const normalizedLocale = String(locale || "").split("-")[0] || "ar";

    const typeAuction =
      auction.type_auction || (offer as any).animal?.type_animal || "";
    const isGroupAuction = typeAuction === "stable_camel";

    if (isGroupAuction) {
      const groupId = auction.group_auction_id;
      if (!groupId) return null;
      return `/${normalizedLocale}/annual-auctions/${encodeURIComponent(String(groupId))}/results`;
    }

    const id =
      auction.id || auction.group_auction_id || auction.auction_group_id;
    if (!id) return null;
    return `/${normalizedLocale}/camels/${encodeURIComponent(String(id))}`;
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(isAr ? "ar-SA" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  /* ── Error state ── */
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 mb-4 rounded-full bg-red-50 flex items-center justify-center">
          <IconX className="w-8 h-8 text-red-400" />
        </div>
        <p className="text-red-600 font-semibold text-lg mb-1">
          {t("error_loading")}
        </p>
        <p className="text-gray-400 text-sm">
          {isAr ? "حاول مرة أخرى لاحقاً" : "Please try again later"}
        </p>
      </div>
    );
  }

  const isInitialLoading = isLoading && !data;

  return (
    <div className="space-y-5">
      {/* ═══════════ Header Card ═══════════ */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-white to-primary/[0.03] border border-gray-100/80 rounded-2xl shadow-sm">
        {/* Decorative corner */}
        <div className="absolute top-0 end-0 w-32 h-32 bg-gradient-to-bl from-primary/[0.06] to-transparent rounded-bl-full pointer-events-none" />

        <div className="relative p-5 sm:p-6">
          {/* Title Row */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/20">
                <IconTag className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                  {t("title")}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {offers.length > 0 && (
                    <span>
                      {offers.length} {isAr ? "عرض" : "offer(s)"}
                    </span>
                  )}
                </p>
              </div>
            </div>
            {isFetching && !isInitialLoading && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/5">
                <Spinner size="sm" color="primary" />
                <span className="text-xs text-primary/70 font-medium hidden sm:inline">
                  {isAr ? "تحديث..." : "Updating..."}
                </span>
              </div>
            )}
          </div>

          {/* ── Animal Type Switcher ── */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {(["camel"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setAnimalType(type)}
                className={`
                  relative px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200
                  ${
                    animalType === type
                      ? "bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/25 scale-[1.02]"
                      : "bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-700 border border-gray-100"
                  }
                `}
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span>🐪</span>
                  {t(`animal.${type}`)}
                </span>
              </button>
            ))}
          </div>

          {/* ── Actor Type Tabs (only when not passed as prop) ── */}
          {!actorTypeProp && (
            <div className="mb-4">
              <Tabs
                selectedKey={actorType}
                onSelectionChange={(key) => setActorType(key as ActorType)}
                variant="solid"
                color="primary"
                classNames={{
                  tabList: "bg-gray-100/80 p-1 rounded-xl gap-1",
                  tab: "px-5 py-2.5 text-sm font-semibold",
                  cursor: "bg-primary shadow-lg shadow-primary/20 rounded-lg",
                }}
              >
                <Tab key="buyer" title={t("as_buyer")} />
                <Tab key="seller" title={t("as_seller")} />
              </Tabs>
            </div>
          )}

          {/* ── Status Filter Pills ── */}
          <div className="flex flex-wrap gap-2 mb-4">
            {(
              ["all", "pending", "accepted", "rejected", "cancelled"] as const
            ).map((status) => {
              const isActive = statusFilter === status;
              const meta = status !== "all" ? statusMeta[status] : null;
              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`
                    flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200
                    ${
                      isActive
                        ? status === "all"
                          ? "bg-primary text-white shadow-md shadow-primary/20"
                          : `${meta?.bg} ${meta?.text} ring-1 ${meta?.ring} shadow-sm`
                        : "bg-gray-50 text-gray-500 hover:bg-gray-100 border border-transparent hover:border-gray-200"
                    }
                  `}
                >
                  {status !== "all" && (
                    <span
                      className={`w-2 h-2 rounded-full ${isActive ? meta?.dot : "bg-gray-300"}`}
                    />
                  )}
                  <span>
                    {status === "all" ? t("filter.all") : t(`status.${status}`)}
                  </span>
                  {statusCounts[status] > 0 && (
                    <span
                      className={`
                      min-w-[18px] h-[18px] flex items-center justify-center rounded-full text-[10px] font-bold
                      ${
                        isActive
                          ? status === "all"
                            ? "bg-white/25 text-white"
                            : `${meta?.dot} text-white`
                          : "bg-gray-200 text-gray-600"
                      }
                    `}
                    >
                      {statusCounts[status]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── Search Bar ── */}
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none">
              <IconSearch className="w-4 h-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder={t("search_placeholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="
                w-full ps-10 pe-4 py-2.5 bg-gray-50 border border-gray-200/80 rounded-xl text-sm
                placeholder:text-gray-400 text-gray-700
                focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 focus:bg-white
                transition-all duration-200
              "
            />
          </div>
        </div>
      </div>

      {/* ═══════════ Content ═══════════ */}
      {isInitialLoading ? (
        <div className="flex justify-center py-20">
          <AtayaLoader />
        </div>
      ) : offers.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-20 text-center bg-gradient-to-b from-gray-50/50 to-white rounded-2xl border border-dashed border-gray-200">
          <div className="w-20 h-20 mb-4 rounded-2xl bg-gray-100 flex items-center justify-center">
            <IconEmpty className="w-10 h-10 text-gray-300" />
          </div>
          <p className="text-gray-500 font-semibold mb-1">{t("no_offers")}</p>
          <p className="text-xs text-gray-400 max-w-[240px]">
            {isAr
              ? "لا توجد عروض شراء حالياً بالفلاتر المحددة"
              : "No purchase offers match the selected filters"}
          </p>
        </div>
      ) : (
        /* Offer Cards */
        <div className="grid gap-4">
          {offers.map((offer, idx) => {
            const statusConfig = getStatusConfig(offer.status);
            const animalInfo = getAnimalInfo(offer);
            const counterparty =
              effectiveActorType === "buyer" ? offer.seller : offer.buyer;
            const meta = statusMeta[offer.status] || statusMeta.cancelled;

            const auction = (offer as any).auction || {};
            const offerAuctionId =
              auction.id ||
              auction.group_auction_id ||
              auction.auction_group_id;
            const isHighlighted =
              highlightedAuctionId &&
              String(offerAuctionId ?? "") === highlightedAuctionId;

            return (
              <div
                key={offer.id}
                className={`
                  group relative bg-white rounded-2xl overflow-hidden
                  shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]
                  transition-all duration-300 hover:-translate-y-0.5
                  ${
                    isHighlighted
                      ? "border border-red-400 ring-2 ring-red-300/70"
                      : "border border-gray-100/80"
                  }
                `}
                style={{ animationDelay: `${idx * 40}ms` }}
              >
                {/* Status accent bar */}
                <div
                  className={`absolute top-0 start-0 w-1 h-full ${
                    isHighlighted ? "bg-red-500" : meta.dot
                  } rounded-s-2xl`}
                />

                <div className="flex flex-col sm:flex-row gap-4 p-4 sm:p-5 ps-5 sm:ps-6">
                  {/* Animal Image */}
                  {animalInfo.image && (
                    <div className="shrink-0 relative">
                      <div className="w-20 h-20 sm:w-[100px] sm:h-[100px] rounded-xl overflow-hidden ring-2 ring-gray-100 group-hover:ring-primary/20 transition-all duration-300">
                        <img
                          src={animalInfo.image}
                          alt={animalInfo.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      {/* Animal type badge */}
                      <span className="absolute -bottom-1 -end-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-white shadow-sm border border-gray-100 text-gray-500">
                        🐪
                      </span>
                    </div>
                  )}

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                      <div>
                        <h3 className="font-bold text-gray-900 text-base sm:text-lg leading-tight group-hover:text-primary transition-colors duration-200">
                          {animalInfo.name}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-400">
                          <IconTag className="w-3 h-3" />
                          <span>{offer.unique_id}</span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${meta.bg} ${meta.text} ring-1 ${meta.ring}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${meta.dot} animate-pulse`}
                        />
                        {statusConfig.label}
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 mb-3">
                      {/* Animal Type */}
                      <div className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center shrink-0 mt-0.5">
                          <IconShield className="w-3.5 h-3.5 text-amber-500" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] text-gray-400 font-medium block leading-tight">
                            {t("animal_type")}
                          </span>
                          <span className="text-sm font-semibold text-gray-800 truncate block">
                            {getAnimalTypeLabel(
                              offer.animal?.type_animal || offer.animal_type,
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Amount */}
                      <div className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0 mt-0.5">
                          <IconMoney className="w-3.5 h-3.5 text-emerald-500" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] text-gray-400 font-medium block leading-tight">
                            {t("full_amount")}
                          </span>
                          <span className="text-sm font-bold text-primary truncate block">
                            <Money value={offer.full_amount} />
                          </span>
                        </div>
                      </div>

                      {/* Counterparty */}
                      <div className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                          <IconUser className="w-3.5 h-3.5 text-blue-500" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] text-gray-400 font-medium block leading-tight">
                            {effectiveActorType === "buyer"
                              ? t("seller")
                              : t("buyer")}
                          </span>
                          <span className="text-sm font-semibold text-gray-800 truncate block">
                            {counterparty?.name || "—"}
                          </span>
                        </div>
                      </div>

                      {/* Date */}
                      <div className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center shrink-0 mt-0.5">
                          <IconCalendar className="w-3.5 h-3.5 text-violet-500" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] text-gray-400 font-medium block leading-tight">
                            {t("date")}
                          </span>
                          <span className="text-sm font-semibold text-gray-800 truncate block">
                            {formatDate(offer.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Deposit Info */}
                    {offer.deposit_amount &&
                      Number(offer.deposit_amount) > 0 && (
                        <div className="flex items-center gap-2 text-xs bg-primary/5 text-primary/80 px-3 py-1.5 rounded-lg mb-3 w-fit font-medium">
                          <IconShield className="w-3.5 h-3.5" />
                          {t("deposit")}: <Money value={offer.deposit_amount} />
                        </div>
                      )}

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100/80">
                      {/* View Auction */}
                      <Button
                        size="sm"
                        variant="flat"
                        className="font-semibold border border-gray-200 bg-gray-50 hover:bg-gray-100"
                        onPress={() => {
                          const url = getAuctionUrl(offer);
                          if (!url) {
                            toast.error(
                              isAr
                                ? "لا يمكن فتح المزاد"
                                : "Cannot open auction",
                            );
                            return;
                          }
                          router.push(url);
                        }}
                      >
                        {t("view_auction")}
                      </Button>

                      {offer.status === "pending" && (
                        <React.Fragment>
                          {effectiveActorType === "seller" ? (
                            <React.Fragment>
                              <Button
                                size="sm"
                                className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20 font-semibold px-5 hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
                                onPress={() => {
                                  setActionModal({
                                    open: true,
                                    offerId: offer.id,
                                    action: "accepted",
                                  });
                                  setModalAmount("");
                                }}
                                startContent={<IconCheck className="w-4 h-4" />}
                              >
                                {t("action.accept")}
                              </Button>
                              <Button
                                size="sm"
                                className="bg-gradient-to-r from-red-500 to-red-600 text-white shadow-md shadow-red-500/20 font-semibold px-5 hover:shadow-lg hover:shadow-red-500/30 transition-all"
                                onPress={() => {
                                  setActionModal({
                                    open: true,
                                    offerId: offer.id,
                                    action: "rejected",
                                  });
                                  setModalAmount("");
                                }}
                                startContent={<IconX className="w-4 h-4" />}
                              >
                                {t("action.reject")}
                              </Button>
                            </React.Fragment>
                          ) : (
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-gray-600 to-gray-700 text-white shadow-md shadow-gray-500/20 font-semibold px-5 hover:shadow-lg hover:shadow-gray-500/30 transition-all"
                              onPress={() => {
                                // عند الإلغاء، نستخدم auction_price كحد أدنى للمبلغ الجديد
                                setActionModal({
                                  open: true,
                                  offerId: offer.id,
                                  action: "cancelled",
                                  currentAmount: offer.auction_price,
                                });
                                setModalAmount("");
                              }}
                              startContent={<IconX className="w-4 h-4" />}
                            >
                              {t("action.cancel")}
                            </Button>
                          )}
                        </React.Fragment>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══════════ Action Confirmation Modal ═══════════ */}
      {actionModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setActionModal((s) => ({ ...s, open: false }))}
        >
          <div
            className="w-full max-w-[420px] bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            dir={isAr ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className={`px-5 py-4 ${
                actionModal.action === "accepted"
                  ? "bg-gradient-to-r from-emerald-600 to-emerald-500"
                  : actionModal.action === "rejected"
                    ? "bg-gradient-to-r from-red-600 to-red-500"
                    : "bg-gradient-to-r from-gray-700 to-gray-600"
              } text-white`}
            >
              <h3 className="font-bold text-base">
                {actionModal.action === "accepted" && t("action.accept_title")}
                {actionModal.action === "rejected" && t("action.reject_title")}
                {actionModal.action === "cancelled" && t("action.cancel_title")}
              </h3>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                {actionModal.action === "accepted" && t("action.accept_desc")}
                {actionModal.action === "rejected" && t("action.reject_desc")}
                {actionModal.action === "cancelled" && t("action.cancel_desc")}
              </p>

              {/* Amount update field for buyer cancel */}
              {actionModal.action === "cancelled" && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">
                    {t("action.update_amount")}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={modalAmount}
                    onChange={(e) => setModalAmount(e.target.value)}
                    placeholder={t("action.amount_placeholder")}
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all text-base font-semibold text-center"
                    dir="ltr"
                  />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-5 py-3 bg-gray-50 border-t border-gray-100">
              <Button
                size="sm"
                variant="flat"
                className="px-4 font-semibold"
                onPress={() => setActionModal((s) => ({ ...s, open: false }))}
              >
                {t("action.close")}
              </Button>
              <Button
                size="sm"
                isLoading={updateMutation.isPending}
                className={`px-5 font-bold text-white ${
                  actionModal.action === "accepted"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : actionModal.action === "rejected"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-gray-700 hover:bg-gray-800"
                }`}
                onPress={() => {
                  const amount = modalAmount ? Number(modalAmount) : undefined;

                  // تحقق: في حالة الإلغاء مع تعديل المبلغ، يجب أن يكون المبلغ الجديد أكبر من auction_price
                  if (
                    actionModal.action === "cancelled" &&
                    amount !== undefined &&
                    actionModal.currentAmount
                  ) {
                    const minAmount = Number(actionModal.currentAmount);
                    if (Number.isFinite(minAmount) && amount <= minAmount) {
                      toast.error(t("validation.invalid_amount"));
                      return;
                    }
                  }

                  handleAction(actionModal.offerId, actionModal.action, amount);
                  setActionModal((s) => ({ ...s, open: false }));
                }}
              >
                {t("action.confirm")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
