// src/lib/meta.ts
import { Metadata } from "next";
import { OpenGraph } from "next/dist/lib/metadata/types/opengraph-types";
import { getLocale, getTranslations } from "next-intl/server";
import { Locale } from "next-intl";
import { locales } from "./config";

/** Default meta keywords (AR) — platform + auctions + racing + supplies + veterinary + major events */
export const SEO_KEYWORDS_AR: readonly string[] = [
  "قوافل",
  "منصة قوافل",
  "مزادات",
  "مزادات السعودية",
  "مزادات الإبل",
  "مزاد",
  "السعودية",
  "أبل",
  "إبل",
  "مزاين",
  "سباق",
  "سباقات",
  "الصياهد",
  "بيع أبل",
  "شراء أبل",
  "بيع إبل",
  "شراء إبل",
  "بيع وشراء الإبل",
  "ميدان",
  "ميادين",
  "مستلزمات أبل",
  "مستلزمات إبل",
  "أدوية أبل",
  "أدوية إبل",
  "بيطر",
  "بيطار",
  "بيطري",
  "بيطرية",
  "خدمات بيطرية",
  "فحص بيطري",
  "كاس السعودية",
  "كأس السعودية",
  "مهرجان الملك عبدالعزيز",
  "مهرجان الملك عبد العزيز",
  "نادي الإبل",
  "عروض إبل",
  "مزاد إبل",
  "مزاد أبو عبيد",
  "أبو عبيد",
  "نقل حيوانات",
  "خدمات نقل",
  "نقل الإبل",
  "عزبة",
  "مزادات الإبل",
];

/** Default meta keywords (EN) — mirrors Arabic themes for bilingual SEO */
export const SEO_KEYWORDS_EN: readonly string[] = [
  "Qawafel",
  "Qawafel platform",
  "Saudi Arabia",
  "Saudi auctions",
  "camel auctions",
  "auction",
  "camels",
  "camel racing",
  "racing",
  "races",
  "racecourse",
  "racetracks",
  "camel beauty contest",
  "camel pageants",
  "Al Sayahd",
  "buy camels",
  "sell camels",
  "buy and sell camels",
  "camel listings",
  "camel listings",
  "camel supplies",
  "camel medicine",
  "veterinarian",
  "veterinary",
  "veterinary services",
  "veterinary check",
  "King Abdulaziz Camel Festival",
  "Camel Club",
  "Abu Ubaid",
  "camel transport",
  "transport services",
  "stable",
  "stud farm",
  "ranch",
  "farm",
];

export const siteConfig = {
  title: "Qawafel",
  description: {
    en: "At Qawafel, we specialize in camel services, providing expert solutions for auctions, veterinary care, and transportation.",
    ar: "في قوافل، نحن متخصصون في خدمات الإبل، نقدم حلولًا احترافية للمزادات والفحص البيطري وخدمات النقل.",
  },
  siteName: "Qawafel",
  image: "/images/home/ataya-og.png",
  url: "https://qawafel.sa",
  social: {
    twitter: "@qawafel_sa",
    instagram: "qawafel_sa",
  },
};

export const metaObject = async (
  titleKey?: string,
  descriptionKey?: string,
  openGraph?: OpenGraph,
  overrideImage?: string,
  overrideUrl?: string,
): Promise<Metadata> => {
  const [t, locale] = await Promise.all([
    getTranslations("METADATA"),
    getLocale(),
  ]);

  const currentLocale = locale as Locale;

  const fullTitle = titleKey ? `${t("WEBSITE")} - ${titleKey}` : t("WEBSITE");

  const translatedDescription = descriptionKey
    ? descriptionKey
    : siteConfig.description[locale as keyof typeof siteConfig.description];

  const canonicalUrl = overrideUrl
    ? new URL(`/${locale}${overrideUrl}`, siteConfig.url).toString()
    : new URL(`/${locale}`, siteConfig.url).toString();

  const hreflangLinks = locales.map((loc) => ({
    href: `/${loc}${overrideUrl || ""}`,
    hrefLang: loc,
  }));

  const manifestPath = `/manifest/${currentLocale}.json`;

  const keywords =
    currentLocale === "ar" ? [...SEO_KEYWORDS_AR] : [...SEO_KEYWORDS_EN];

  return {
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical: canonicalUrl,
      languages: hreflangLinks.reduce<Record<string, string>>(
        (acc, { href, hrefLang }) => {
          acc[hrefLang] = href;
          return acc;
        },
        {},
      ),
    },
    title: fullTitle,
    description: translatedDescription,
    keywords,
    authors: [{ name: siteConfig.siteName, url: siteConfig.url }],
    creator: siteConfig.siteName,
    publisher: siteConfig.siteName,
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: {
      google:
        process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION ||
        "0smSYDCkjLOrYHRj3zcWU8TNh9076X0yNOJ-cizbdtI",
      yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || "",
    },
    icons: {
      icon: "/favicon.svg?v=20260822",
      shortcut: "/favicon.svg?v=20260822",
      apple: "/logo.png",
      other: {
        rel: "logo",
        url: "/logo.png",
      },
    },
    openGraph: {
      ...openGraph,
      title: fullTitle,
      description: translatedDescription,
      url: canonicalUrl,
      siteName: siteConfig.siteName,
      images: [
        {
          url: overrideImage || siteConfig.image,
          alt: t("OPEN_GRAPH_IMAGE_ALT") || "Qawafel - Camels",
        },
      ],
      locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: translatedDescription,
      images: {
        url: overrideImage || siteConfig.image,
        alt: t("OPEN_GRAPH_IMAGE_ALT") || "Qawafel - Camels",
      },
    },
    applicationName: "Qawafel",
    formatDetection: { telephone: true },
    appleWebApp: {
      title: fullTitle,
      capable: true,
      statusBarStyle: "default",
      startupImage: "/logo.png",
    },
    other: {
      "mobile-web-app-capable": "yes",
      manifest: manifestPath,
    },
  };
};
