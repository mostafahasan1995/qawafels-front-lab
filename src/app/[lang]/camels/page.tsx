import { getAuctionConfig } from "@/actions/config-mazad";
import { getCamelOffers } from "@/actions/auction";
import ClientAuctionPage from "@/(pages)/mazadat-list/page";
import { metaObject } from "@/config/site.config";
import { fetchGeneralSettings } from "@/lib/api";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  const isArabic = locale === "ar";
  return metaObject(
    isArabic ? "الإبل" : "Camels",
    isArabic ? "تصفح عروض الإبل المتاحة." : "Browse available camel listings.",
    undefined,
    undefined,
    "/camels",
  );
}

export default async function CamelsPage() {
  const locale = await getLocale();
  // An unreachable API must not 500 the page; an empty map reads as
  // "not disabled" below, so the page stays available.
  const settings = await fetchGeneralSettings(locale).catch(
    () => ({}) as Record<string, any>,
  );
  if (settings?.offer_web_enabled === false) notFound();

  const [initialData, config] = await Promise.all([
    getCamelOffers({ page: 1, per_page: 12 }),
    getAuctionConfig("camel"),
  ]);

  return (
    <ClientAuctionPage
      initialData={initialData}
      config={config}
      animalType="camel"
      mode="offers"
    />
  );
}
