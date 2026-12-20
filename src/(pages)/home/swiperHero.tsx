"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper/types";
import { Pagination, Autoplay } from "swiper/modules";
import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "swiper/css";
import "swiper/css/pagination";
import DynamicButton from "@/components/button";
import { useLocale } from "next-intl";
import { cn } from "@/utlis";

interface Banner {
  title: string;
  body: string;
  color?: string;
  button_name?: string;
  button_link?: string;
  media_files?: {
    mobile?: { id?: number | null; url?: string } | null;
    web?: { id?: number | null; url?: string } | null;
  } | null;
  isShowcase?: boolean;
}

const GENERATED_SHOWCASE_IMAGES = [
  "/images/hero/qawafel-ai-sunrise.png",
  "/images/hero/qawafel-ai-night.png",
  "/images/hero/qawafel-ai-family.png",
];

const GENERATED_SHOWCASE_FALLBACKS: Banner[] = GENERATED_SHOWCASE_IMAGES.map(
  (url) => ({
    title: "",
    body: "",
    isShowcase: true,
    media_files: {
      mobile: { url },
      web: { url },
    },
  }),
);

function openBannerLink(url?: string | null) {
  if (!url || typeof url !== "string" || !url.trim()) return;
  window.open(url.trim(), "_blank");
}

function sanitizeBannerText(value?: string) {
  return (value || "")
    .replace(/عطايا/g, "قوافل")
    .replace(/Ataya/gi, "Qawafel")
    .replace(/والخيول|و الخيول|خيول و/gi, "")
    .replace(/horses and|and horses/gi, "");
}

export default function HeroSlider({ banners }: { banners: Banner[] }) {
  const [currentSlide, setCurrentSlide] = useState(1);
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const locale = useLocale();
  const isRtl = locale.toLowerCase().startsWith("ar");

  const processedBanners = (banners || []).map((banner) => {
    const rawColor = String(banner.color || "").trim();
    const normalizedColor =
      /^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(
        rawColor,
      )
        ? `#${rawColor}`
        : rawColor;

    return {
      ...banner,
      color: normalizedColor,
      title: sanitizeBannerText(banner.title),
      body: sanitizeBannerText(banner.body),
    };
  });

  const DEFAULT_IMAGE_URLS = [
    "https://dev-endpoint.ataya.sa/storage/images/default/default.webp",
    "https://dev-endpoint.qawafel.sa/storage/images/default/default.webp",
    "https://api-staging.qawafels.com/storage/images/default/default.webp",
  ];

  const isRealImage = (url?: string | null) => {
    const value = String(url || "").trim();
    return Boolean(value && !DEFAULT_IMAGE_URLS.includes(value));
  };

  const slides = processedBanners.length
    ? processedBanners.map((banner, index) => {
        // Bundled showcase art is a FALLBACK, never an override: a banner the
        // admin uploaded in the dashboard always keeps its own image.
        const hasOwnImage =
          isRealImage(banner.media_files?.web?.url) ||
          isRealImage(banner.media_files?.mobile?.url);
        if (hasOwnImage) return banner;

        const generatedImage =
          GENERATED_SHOWCASE_IMAGES[index % GENERATED_SHOWCASE_IMAGES.length];
        if (!generatedImage) return banner;

        return {
          ...banner,
          isShowcase: true,
          media_files: {
            mobile: { url: generatedImage },
            web: { url: generatedImage },
          },
        };
      })
    : GENERATED_SHOWCASE_FALLBACKS;

  const getImage = (slide: Banner, type: "mobile" | "web") => {
    const preferred = slide.media_files?.[type]?.url;
    const fallback =
      type === "mobile"
        ? slide.media_files?.web?.url
        : slide.media_files?.mobile?.url;
    return isRealImage(preferred)
      ? preferred || ""
      : isRealImage(fallback)
        ? fallback || ""
        : "";
  };

  return (
    <section className="qawafil-hero relative overflow-hidden bg-white py-2 sm:py-3 lg:py-4">
      <div className="pointer-events-none absolute -left-24 -top-32 h-80 w-80 rounded-full bg-[#C8A96B]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -right-20 h-96 w-96 rounded-full bg-[#0E4C43]/10 blur-3xl" />

      <div className="relative mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-8">
        <div className="relative h-[410px] overflow-hidden rounded-[26px] border border-[#C8A96B]/20 bg-gradient-to-br from-white via-[#fefdfb] to-[#faf6f0] shadow-[0_32px_80px_-44px_rgba(68,37,24,0.35)] sm:h-[500px] sm:rounded-[34px] lg:h-[min(62vh,650px)]">
          <Swiper
            modules={[Pagination, Autoplay]}
            pagination={
              slides.length > 1
                ? { clickable: true, el: ".qawafil-hero-pagination" }
                : false
            }
            autoplay={
              slides.length > 1
                ? { delay: 6000, disableOnInteraction: false }
                : false
            }
            loop={slides.length > 1}
            slidesPerView={1}
            speed={950}
            onSwiper={setSwiper}
            onSlideChange={(instance) =>
              setCurrentSlide(instance.realIndex + 1)
            }
            className="h-full w-full"
          >
            {slides.map((slide, index) => {
              const desktopImage = getImage(slide, "web");
              const mobileImage = getImage(slide, "mobile");
              const hasImage = Boolean(desktopImage || mobileImage);

              return (
                <SwiperSlide key={`${index}-${slide.title}`}>
                  <div className="relative h-full w-full overflow-hidden">
                    {hasImage ? (
                      <picture>
                        {mobileImage && (
                          <source
                            media="(max-width: 639px)"
                            srcSet={mobileImage}
                          />
                        )}
                        <img
                          src={desktopImage || mobileImage}
                          alt=""
                          className="qawafil-hero-media absolute inset-0 h-full w-full object-cover"
                          loading={index === 0 ? "eager" : "lazy"}
                        />
                      </picture>
                    ) : (
                      <div
                        className="qawafil-hero-media absolute inset-0"
                        style={{
                          background:
                            slide.color ||
                            "linear-gradient(135deg, #6d422b 0%, #442518 55%, #2d170f 100%)",
                        }}
                      />
                    )}

                    <div
                      className={cn(
                        "absolute inset-0",
                        slide.isShowcase
                          ? "bg-[linear-gradient(180deg,rgba(34,20,12,0.02)_40%,rgba(34,20,12,0.5)_100%)]"
                          : "bg-[linear-gradient(180deg,rgba(34,20,12,0.08)_0%,rgba(34,20,12,0.2)_36%,rgba(34,20,12,0.82)_100%)] sm:bg-[linear-gradient(90deg,rgba(35,21,13,0.82)_0%,rgba(35,21,13,0.62)_38%,rgba(35,21,13,0.08)_76%)] rtl:sm:bg-[linear-gradient(270deg,rgba(35,21,13,0.82)_0%,rgba(35,21,13,0.62)_38%,rgba(35,21,13,0.08)_76%)]",
                      )}
                    />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(255,255,255,0.14),transparent_35%)]" />

                    <div className="absolute inset-0 flex items-end px-5 pb-28 pt-10 sm:items-center sm:px-[7%] sm:pb-24 sm:pt-8">
                      <motion.div
                        key={`${currentSlide}-${index}`}
                        initial={{ opacity: 0, x: isRtl ? 42 : -42 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.75,
                          delay: 0.18,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="max-w-2xl text-white"
                      >
                        {slide.title && (
                          <motion.div
                            initial={{
                              opacity: 0,
                              y: 24,
                              filter: "blur(8px)",
                            }}
                            animate={{
                              opacity: 1,
                              y: 0,
                              filter: "blur(0px)",
                            }}
                            transition={{ duration: 0.7, delay: 0.25 }}
                            className="qawafil-hero-title text-2xl font-extrabold leading-[1.45] drop-shadow-lg sm:text-4xl md:text-5xl"
                            dangerouslySetInnerHTML={{ __html: slide.title }}
                          />
                        )}
                        {slide.body && (
                          <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.65, delay: 0.36 }}
                            className="qawafil-hero-body mt-3 max-w-xl text-sm leading-7 text-white/90 drop-shadow sm:mt-5 sm:text-lg sm:leading-8"
                            dangerouslySetInnerHTML={{ __html: slide.body }}
                          />
                        )}

                        {slide.button_name && (
                          <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.55, delay: 0.46 }}
                            className="mt-5 sm:mt-7"
                          >
                            <DynamicButton
                              onClick={() => openBannerLink(slide.button_link)}
                              className="rounded-xl border border-white/35 bg-white px-6 py-3 font-semibold text-[#442518] shadow-[0_14px_35px_-18px_rgba(0,0,0,0.65)] transition-transform hover:-translate-y-0.5"
                            >
                              {slide.button_name}
                            </DynamicButton>
                          </motion.div>
                        )}
                      </motion.div>
                    </div>
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>

          <div className="absolute inset-x-5 bottom-5 z-20 flex items-center gap-3 sm:inset-x-[7%] sm:bottom-7">
            {slides.length > 1 && (
              <div className="flex items-center gap-2" dir="ltr">
                <motion.button
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => swiper?.slidePrev()}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#442518] sm:h-11 sm:w-11"
                  aria-label="Previous"
                >
                  <ChevronLeft className="h-5 w-5" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => swiper?.slideNext()}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#442518] sm:h-11 sm:w-11"
                  aria-label="Next"
                >
                  <ChevronRight className="h-5 w-5" />
                </motion.button>
              </div>
            )}

            <div className="qawafil-hero-pagination flex flex-1 items-center gap-2" />

            <div className="min-w-[62px] text-end text-sm font-bold tabular-nums text-white/90 sm:text-base">
              <span className="text-white">
                {String(currentSlide).padStart(2, "0")}
              </span>
              <span className="mx-1.5 text-white/40">/</span>
              <span className="text-white/55">
                {String(slides.length).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
