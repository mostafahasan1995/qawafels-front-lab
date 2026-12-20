// Home page server component
// Note: client components are imported statically; no next/dynamic with ssr:false inside server files
import ServicesSection from "@/(pages)/home/services";
import StatsSection from "@/(pages)/home/stats";
import PlatformsPage from "@/(pages)/home/types";
import HeroSlider from "@/(pages)/home/swiperHero";
import Partner from "@/(pages)/home/partners";
import { getTranslations } from "next-intl/server";
import {
  metaObject,
  siteConfig,
  SEO_KEYWORDS_AR,
  SEO_KEYWORDS_EN,
} from "@/config/site.config";
import { getBannersByCategory } from "@/actions/banners";
import { getHomePartners } from "@/actions/partners";
import { fetchGeneralSettings } from "@/lib/api";
import { getLocale } from "next-intl/server";
import LoginRequiredHomeToast from "@/components/auth/LoginRequiredHomeToast";
import RemainingPaymentBanner from "@/components/payment/RemainingPaymentBanner";

export const revalidate = 0;

export async function generateMetadata() {
  const locale = await getLocale();
  const isArabic = locale === "ar";

  const meta = await metaObject(
    "Qawafel",
    isArabic
      ? "منصة قوافل للمزادات والعروض في السعودية: مزادات الإبل، عروض البيع والشراء، وخدمات متخصصة مثل الفحص البيطري وخدمات النقل. اكتشف عروض أبو عبيد واستعرض أحدث الإعلانات والمزادات المباشرة."
      : "Qawafel is a Saudi platform for auctions and listings—camel auctions, buying & selling offers, and specialized services like veterinary checks and transportation. Explore Abu Ubaid offers and browse the latest live auctions and listings.",
    {
      images: [
        {
          url: "/logo.png",
          alt: "Qawafel Auctions - مزادات الإبل",
        },
      ],
    },
    "/logo.png",
    "/",
  );

  return {
    ...meta,
    keywords: isArabic ? [...SEO_KEYWORDS_AR] : [...SEO_KEYWORDS_EN],
  };
}

export default async function HomePage() {
  const t = await getTranslations("SERVICES");
  const locale = await getLocale();

let banners: any[] = [];
  let partners: any[] = [];
  const DEFAULT_IMAGE_PATTERN = /\/storage\/images\/default\//;

  try {
    const [bannersRes, partnersRes] = await Promise.all([
      getBannersByCategory("home"),
      getHomePartners(),
    ]);

    banners = bannersRes?.data ?? [];
    partners =
      partnersRes?.data
        ?.map((p: any) => ({
          src: p.media_files?.logo?.url || "/images/default-partner.png",
          alt: p.url || "Partner",
          href: p.url || "#",
        }))
        .filter((p: { src: string }) => !DEFAULT_IMAGE_PATTERN.test(p.src)) ||
      [];
  } catch (err) {
    console.error("Home page data fetch failed:", err);
  }

  const settings = await fetchGeneralSettings(locale).catch(
    () => ({}) as Record<string, any>,
  );

  const allServices = [
    {
      title: t("medical_services_title"),
      description: t("medical_services_desc"),
      href: "services/medical",
      icon: "🏥",
      enabled: settings?.medical_service_web_enabled !== false,
    },
    {
      title: t("transport_services_title"),
      description: t("transport_services_desc"),
      href: "services/transport",
      icon: "🚚",
      enabled: settings?.transport_service_web_enabled !== false,
    },
    {
      title: t("animal_products_title"),
      description: t("animal_products_desc"),
      href: "services/products",
      icon: "🛍️",
      enabled: settings?.product_web_enabled !== false,
    },
  ];

  const services = allServices.filter((s) => s.enabled);

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name:
      locale === "ar" ? "قوافل - منصة المزادات" : "Qawafel - Auction Platform",
    description:
      siteConfig.description[locale as keyof typeof siteConfig.description],
    url: siteConfig.url,
    mainEntity: {
      "@type": "Organization",
      name: siteConfig.siteName,
      url: siteConfig.url,
      logo: `${siteConfig.url}/logo.png`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteConfig.url}/${locale}/camels?search={search_term}`,
      "query-input": "required name=search_term",
    },
  };

  const servicesJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: locale === "ar" ? "خدماتنا" : "Our Services",
    itemListElement: [
      {
        "@type": "Service",
        position: 1,
        name: locale === "ar" ? "مزادات الإبل" : "Camel Auctions",
        description:
          locale === "ar"
            ? "مزادات متخصصة للإبل والمجاهيم"
            : "Specialized auctions for camels",
        provider: { "@type": "Organization", name: siteConfig.siteName },
      },
      {
        "@type": "Service",
        position: 2,
        name: locale === "ar" ? "خدمات بيطرية" : "Veterinary Services",
        description:
          locale === "ar"
            ? "فحص وعلاج بيطري متخصص"
            : "Specialized veterinary examination and treatment",
        provider: { "@type": "Organization", name: siteConfig.siteName },
      },
      {
        "@type": "Service",
        position: 3,
        name: locale === "ar" ? "خدمات النقل" : "Transport Services",
        description:
          locale === "ar"
            ? "نقل آمن للإبل"
            : "Safe transport for camels",
        provider: { "@type": "Organization", name: siteConfig.siteName },
      },
    ],
  };

  return (
    <div>
      <LoginRequiredHomeToast />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(servicesJsonLd) }}
      />
      <HeroSlider banners={banners} />
      {/* Signed-in buyer with an unpaid remaining amount: countdown to the deadline. */}
      <RemainingPaymentBanner className="mx-auto mt-6 w-full max-w-7xl px-4" />
      <PlatformsPage />
      <ServicesSection services={services} />
      <StatsSection />
      {partners.length > 0 ? <Partner partners={partners} /> : null}
    </div>
  );
}
