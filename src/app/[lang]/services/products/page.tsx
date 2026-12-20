"use server";

import HeroSlider from "@/(pages)/home/swiperHero";
import { getBannersByCategory } from "@/actions/banners";
import { getProductServices } from "@/actions/services/products";
import ClientCamelProducts from "@/(pages)/services/products";
import { metaObject } from "@/config/site.config";
import { fetchGeneralSettings } from "@/lib/api";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

export async function generateMetadata() {
  const locale = await getLocale();
  const t = await getTranslations({
    locale,
    namespace: "SERVICES_PRODUCTS_PAGE",
  });
  return metaObject(
    t("meta_title"),
    t("meta_description"),
    undefined,
    undefined,
    "/services/products",
  );
}

export default async function CamelProductsPage() {
  const locale = await getLocale();
  // An unreachable API must not 500 the page; an empty map reads as
  // "not disabled" below, so the page stays available.
  const settings = await fetchGeneralSettings(locale).catch(
    () => ({}) as Record<string, any>,
  );
  if (settings?.product_web_enabled === false) notFound();

  const [bannersRes, res] = await Promise.all([
    getBannersByCategory("products"),
    getProductServices({ page: 1, per_page: 12 }),
  ]);
  const banners = bannersRes?.data ?? [];
  const data = res.data;
  return (
    <>
      <HeroSlider banners={banners} />
      <ClientCamelProducts data={data} />
    </>
  );
}
