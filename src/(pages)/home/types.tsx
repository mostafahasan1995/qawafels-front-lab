"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import PlatformsSection from "@/components/hero-card";
import { useGeneralSettings } from "@/lib/clientQueries";

export default function PlatformsPage() {
  const t = useTranslations("PLATFORMS");
  const [mounted, setMounted] = useState(false);

  const { data: settings, isLoading } = useGeneralSettings();

  useEffect(() => {
    setMounted(true);
  }, []);

  // React Query may already contain data in the browser while the server still
  // renders its loading state. Keep the first client render identical to SSR.
  if (!mounted || isLoading) {
    return (
      <section className="py-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-6">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-xl bg-slate-200 animate-pulse"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const isFallback = Boolean((settings as any)?._isFallback);

  const isPlaceholderImage = (url?: unknown) =>
    typeof url === "string" && url.includes("/storage/images/default/");
  const pickImage = (remote: unknown, fallback: string) =>
    typeof remote === "string" && remote.length > 0 && !isPlaceholderImage(remote)
      ? remote
      : fallback;

  const platformsData = [
    {
      id: "camel",
      imgSrc: pickImage(settings?.platform_1_image, "/images/banner.avif"),
      sponsorImageSrc: pickImage(
        settings?.platform_1_sponsor_image,
        "/images/qawafel.png",
      ),
      alt: t("camel_title"),
      test: t("test"),
      title: settings?.platform_1_name || (isFallback ? t("camel_title") : ""),
      buttons: [
        {
          label: t("camel_offers"),
          href: "camels",
          bgClass: "bg-[color:var(--primary)] text-white",
        },
        ...(settings?.individual_auctions_web_enabled !== false ? [{
          label: t("camel_auctions"),
          href: "camels/auctions",
          bgClass: "bg-[#F4EFE9] text-[color:var(--g1)]",
        }] : []),
      ],
      badge: {
        text:
          settings?.platform_1_sponsor_name ||
          (isFallback ? t("camel_badge") : ""),
        test: t("test"),
        bgClass: "bg-white/70",
        borderClass: "",
        textClass: "text-[color:var(--g1)]",
      },
    },
  ];

  return <PlatformsSection platforms={platformsData} />;
}
