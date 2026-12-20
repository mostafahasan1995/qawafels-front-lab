"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import AuctionCard from "@/components/auction-card";
import { getAuctions, getCamelOffers } from "@/actions/auction";
import CamelFiltersAuction from "./mazadFilter";
import { useGeneralSettings } from "@/lib/clientQueries";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { parseMoneyValue } from "@/lib/moneyParse";

function OfferCard({
  item,
  animalType,
  lang,
  platformFallbackImage,
  t,
}: {
  item: any;
  animalType: string;
  lang: string;
  platformFallbackImage: string;
  t: any;
}) {
  const router = useRouter();

  const price =
    parseMoneyValue(item?.final_bid_amount) ?? parseMoneyValue(item?.price) ?? parseMoneyValue(item?.starting_price);
  const formattedPrice =
    price != null
      ? price.toLocaleString("en-US")
      : "0";

  const locationText = [item?.country, item?.state]
    .filter(Boolean)
    .join("، ");

  const goToDetail = () => router.push(`/${lang}/camels/${item.id}`);

  return (
    <article
      className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 relative cursor-pointer border border-slate-200 md:h-full flex flex-col"
      onClick={goToDetail}
    >
      {/* Top accent bar (Qawafel brand color) */}
      <div className="h-1 w-full bg-[#442518]" />

      {/* Media */}
      <div className="relative overflow-hidden h-32">
        <Image
          src={item?.main_image?.url || platformFallbackImage}
          alt={item?.title || ""}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* Body */}
      <div className="p-2.5 text-start flex flex-col gap-1.5 flex-1">
        <div className="flex items-start justify-between gap-1.5">
          <h3
            className="font-bold text-[13px] text-[#442518] leading-snug line-clamp-1"
            title={item?.title}
          >
            {item?.title}
          </h3>
        </div>

        {locationText ? (
          <div className="text-[10px] text-slate-500 truncate">
            {locationText}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-1 text-[10px] text-slate-700">
          {item?.breed ? (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5">
              {item.breed}
            </span>
          ) : null}
          {item?.animal_color ? (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5">
              {t("card.meta_color", { defaultValue: "اللون" })}: {item.animal_color}
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToDetail();
            }}
            className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            {t("card.actions.view", { defaultValue: "تفاصيل الإعلان" })}
          </button>

          <div className="inline-flex items-center gap-1 text-[12px] font-bold text-[#442518]">
            {formattedPrice}
            <Image src="/Riyal.svg" alt={t("currency", { defaultValue: "ريال سعودي" })} width={12} height={12} />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ClientAuctionsPage({
  initialData,
  config,
  animalType = "camel",
  mode = "auctions",
}: {
  initialData: any;
  config: any;
  animalType?: "camel";
  mode?: "offers" | "auctions";
}) {
  const locale = useLocale();
  const lang = locale || "";
  const isArabic = locale === "ar";
  const isOffersMode = mode === "offers";
  const t = useTranslations(isOffersMode ? "OFFERS_LIST" : "AUCTIONS_LIST");
  const tFilters = useTranslations("AUCTIONS_FILTERS");
  const tCamelsList = useTranslations("CAMELS_LIST");
  const { data: settings } = useGeneralSettings();

  const settingUrl = (value: any): string | undefined => {
    if (!value) return undefined;
    if (typeof value === "string") return value;
    if (typeof value === "object" && typeof value.url === "string")
      return value.url;
    return undefined;
  };

  const platformFallbackImage =
    settingUrl((settings as any)?.platform_1_image) || "/images/banner.avif";
  const sponsorName = (settings as any)?.platform_1_sponsor_name;
  const [auctions, setAuctions] = useState(initialData?.data || []);
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [cursor, setCursor] = useState(initialData?.meta?.next_cursor || null);
  useEffect(() => {
    console.log(auctions, "auctions");
  }, [auctions]);
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState<
    { auction_state?: string; status?: string } & Record<string, any>
  >({
    auction_state: "",
    status: "",
  });

  const [hasMore, setHasMore] = useState(
    Boolean(initialData?.meta?.next_cursor),
  );

  const handleAuctionTypeChange = (value: string | null) => {
    const nextType = value ?? "";
    const nextFilters = {
      ...filters,
      auction_type: nextType,
    };

    setFilters(nextFilters);
    fetchCamelsAuctionClient(null, nextFilters);
  };

  const fetchCamelsAuctionClient = async (
    cursorValue?: string | null,
    newFilters = filters,
  ) => {
    console.log("🚀 fetchCamelsAuctionClient called with:", {
      cursorValue,
      newFilters,
    });
    setIsLoading(true);
    try {
      const queryFn = isOffersMode ? getCamelOffers : getAuctions;

      const res = await queryFn({
        page: 1,
        cursor: cursorValue || null,
        per_page: 12,
        filters: newFilters,
      });

      console.log("📊 API Response:", res);
      console.log("📊 Data length:", res.data?.length);

      if (
        !cursorValue &&
        (newFilters as any)?.auction_state === "live" &&
        Array.isArray(res.data) &&
        res.data.length === 0
      ) {
        const fallbackFilters = {
          ...newFilters,
          auction_state: "active",
        };
        const fallbackRes = await queryFn({
          page: 1,
          cursor: null,
          per_page: 12,
          filters: fallbackFilters,
        });

        setAuctions(fallbackRes.data);
        setCursor(fallbackRes.meta?.next_cursor || null);
        setFilters(fallbackFilters);
        return;
      }

      if (!cursorValue) setAuctions(res.data);
      else setAuctions((prev: any[]) => [...prev, ...res.data]);
      setCursor(res.meta?.next_cursor || null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickStatusChange = (value: string | null) => {
    console.log("🔍 handleQuickStatusChange called with:", value);
    const normalized = value === "active" ? "active" : value;
    const nextStatus = normalized ?? "all";

    let nextFilters: Record<string, any>;
    if (isOffersMode) {
      nextFilters = {
        ...filters,
        status: normalized ?? "",
        auction_state: "",
      };
    } else {
      nextFilters = {
        ...filters,
        auction_state: normalized ?? "",
        status: "",
      };
    }

    console.log("🔍 Setting status to:", nextStatus);
    console.log("🔍 Setting filters to:", nextFilters);

    setStatus(nextStatus);
    setFilters(nextFilters);
    fetchCamelsAuctionClient(null, nextFilters);
  };

  const showEmpty =
    !isLoading && Array.isArray(auctions) && auctions.length === 0;

  const resolveAuctionPrice = (auction: any) => {
    const candidates = [
      auction?.current_bid,
      auction?.current_price,
      auction?.highest_bid,
      auction?.market_entry_price,
      auction?.starting_price,
      auction?.price,
      auction?.final_bid_amount,
    ];

    for (const candidate of candidates) {
      const value = Number(candidate);
      if (Number.isFinite(value) && value > 0) {
        return value;
      }
    }

    return null;
  };

  if (!isOffersMode && settings?.individual_auctions_web_enabled === false) return null;

  return (
    <main className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-4">
        <h1 className="text-2xl font-bold flex flex-col gap-1">
          <span className="flex items-center gap-2 flex-wrap">
            {t("heading.camel")}
            {sponsorName ? (
              <span className="inline-flex items-center rounded-full bg-[#F4EFE9] px-3 py-1 text-xs font-semibold text-[#A6743C] border border-[#E5D9C9]">
                {sponsorName}
              </span>
            ) : null}
          </span>
          <span className="text-sm text-gray-500">
            {t("subheading.camel")}
          </span>
        </h1>
      </div>

      <section className="mb-8 rounded-2xl bg-white shadow p-3">
        <p className="text-[11px] text-gray-500 text-start mb-2">
          {t("hint")}
        </p>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            className={`flex flex-col md:flex-row md:flex-wrap items-start md:items-center gap-2 justify-center w-full ${
              isArabic
                ? "md:ml-auto md:justify-end"
                : "md:mr-auto md:justify-start"
            }`}
          >
            {!isOffersMode && (
              <span className="text-sm text-gray-700 shrink-0">
                {t("status.label")}
              </span>
            )}

            <div className="w-full md:flex-1 md:w-auto">
              {/* Mobile: grid layout */}
              <div className="md:hidden flex items-center gap-2">
                <div className="gap-2 flex-1 min-w-0 grid grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleQuickStatusChange(null)}
                    className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                      status === "all"
                        ? "bg-[#A6743C] text-white border-[#A6743C]"
                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                    }`}
                  >
                    {t("status.all")}
                  </button>

                  {isOffersMode ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange("sold")}
                        className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                          status === "sold"
                            ? "bg-[#A6743C] text-white border-[#A6743C]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {t("status.sold")}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange("active")}
                        className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                          status === "active"
                            ? "bg-[#A6743C] text-white border-[#A6743C]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {t("status.active")}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange("inactive")}
                        className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                          status === "inactive"
                            ? "bg-[#A6743C] text-white border-[#A6743C]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {t("status.inactive")}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange("rejected")}
                        className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                          status === "rejected"
                            ? "bg-[#A6743C] text-white border-[#A6743C]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {t("status.rejected")}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange("active")}
                        className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                          status === "live" || status === "active"
                            ? "bg-[#A6743C] text-white border-[#A6743C]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {t("status.active")}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange("upcoming")}
                        className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                          status === "upcoming"
                            ? "bg-[#A6743C] text-white border-[#A6743C]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {t("status.upcoming")}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange("ended")}
                        className={`px-2 py-1.5 rounded-full text-xs border transition-colors text-center leading-tight ${
                          status === "ended"
                            ? "bg-[#A6743C] text-white border-[#A6743C]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {t("status.ended")}
                      </button>
                    </>
                  )}
                </div>

                <CamelFiltersAuction
                  config={config}
                  animalType={animalType}
                  onApply={(f) => {
                    const nextFilters = { ...filters, ...f };
                    setFilters(nextFilters);
                    fetchCamelsAuctionClient(null, nextFilters);
                  }}
                />
              </div>

              {/* Desktop: flex row */}
              <div
                className={`hidden md:flex flex-nowrap items-center gap-2 min-w-max py-1 ${
                  isArabic ? "justify-start" : "justify-start"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleQuickStatusChange(null)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                    status === "all"
                      ? "bg-[#A6743C] text-white border-[#A6743C]"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                  }`}
                >
                  {t("status.all")}
                </button>

                {isOffersMode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange("sold")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        status === "sold"
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {t("status.sold")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange("active")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        status === "active"
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {t("status.active")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange("inactive")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        status === "inactive"
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {t("status.inactive")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange("rejected")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        status === "rejected"
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {t("status.rejected")}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange("active")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        status === "live" || status === "active"
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {t("status.active")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange("upcoming")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        status === "upcoming"
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {t("status.upcoming")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange("ended")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        status === "ended"
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {t("status.ended")}
                    </button>
                  </>
                )}

                {!isOffersMode && (
                  <>
                    <span className="mx-2 h-5 w-px bg-gray-200" />

                    <span className="text-sm text-gray-700 shrink-0">
                      {tFilters("auction_type.label")}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleAuctionTypeChange(null)}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        !filters.auction_type
                          ? "bg-[#A6743C] text-white border-[#A6743C]"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {tCamelsList("all")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAuctionTypeChange("live")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        filters.auction_type === "live"
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {tFilters("auction_type.live")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAuctionTypeChange("electronic")}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors whitespace-nowrap ${
                        filters.auction_type === "electronic"
                          ? "bg-gray-700 text-white border-gray-700"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {tFilters("auction_type.electronic")}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div
            className={`hidden md:flex justify-center ${
              isArabic ? "md:justify-start" : "md:justify-end"
            }`}
          >
            <CamelFiltersAuction
              config={config}
              animalType={animalType}
              onApply={(f) => {
                const nextFilters = { ...filters, ...f };
                setFilters(nextFilters);
                fetchCamelsAuctionClient(null, nextFilters);
              }}
            />
          </div>
        </div>
      </section>

      {showEmpty ? (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-10">
          <div className="grid gap-8 md:grid-cols-2 items-center">
            <div className="order-2 md:order-1">
              <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900">
                {t("empty.title")}
              </h2>
              <p className="mt-2 text-gray-500 leading-relaxed">
                {t("empty.description")}
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setStatus("all");
                    setFilters({ auction_state: "" });
                    setHasMore(false);
                    fetchCamelsAuctionClient(null, { auction_state: "" });
                  }}
                  className="px-6 py-3 rounded-xl text-white bg-[#A6743C] hover:bg-[#8B5E2F] transition-colors"
                >
                  {t("empty.show_all")}
                </button>
              </div>
            </div>

            <div className="order-1 md:order-2">
              <div className="relative w-full overflow-hidden rounded-2xl border bg-gray-50">
                <img
                  src={platformFallbackImage}
                  alt=""
                  className="w-full h-[220px] md:h-[280px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <motion.div
          key={JSON.stringify(filters)}
          className={
            isOffersMode
              ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5"
              : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          }
          initial={false}
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.2 } },
          }}
        >
          {auctions?.map((x: any) => (
            <motion.div
              key={x.id}
              variants={{
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
              }}
            >
              {isOffersMode ? (
                <OfferCard
                  item={x}
                  animalType={animalType}
                  lang={lang}
                  platformFallbackImage={platformFallbackImage}
                  t={t}
                />
              ) : (
                <AuctionCard
                  id={x.id}
                  unique_id={x.unique_id}
                  title={x.title}
                  status={x.auction_state}
                  listingStatus={x.status}
                  auctionType={x.auction_type}
                  animalType={animalType}
                  img={x.main_image?.url || platformFallbackImage}
                  country={x.country || "—"}
                  city={x.state || "—"}
                  breed={x.breed || "—"}
                  color={x.animal_color || "—"}
                  price={x.final_bid_amount}
                  timeLeft={x.auction_start_time}
                  auctionStartTime={x.auction_start_time}
                  auctionEndTime={x.auction_end_time}
                  isFavorite={x.is_favorited}
                  detailPath="/auctions"
                />
              )}
            </motion.div>
          ))}
        </motion.div>
      )}
      {hasMore && (
        <div className="mt-8 text-center">
          <button
            onClick={() => fetchCamelsAuctionClient(cursor)}
            disabled={isLoading}
            className="px-6 py-3 rounded-xl text-white bg-[#A6743C] hover:bg-[#8B5E2F] transition-colors"
          >
            {isLoading ? t("load_more.loading") : t("load_more.more")}
          </button>
        </div>
      )}
    </main>
  );
}

