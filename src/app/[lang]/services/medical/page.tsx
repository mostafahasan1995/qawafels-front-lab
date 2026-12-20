"use server";

import ClientMedicalServices from "@/(pages)/services/medical";
import HeroSlider from "@/(pages)/home/swiperHero";
import { getBannersByCategory } from "@/actions/banners";
import { getMedicalServices } from "@/actions/services/medical-services";
import { metaObject } from "@/config/site.config";
import { fetchGeneralSettings } from "@/lib/api";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export async function generateMetadata() {
  const locale = await getLocale();
  const isArabic = locale === "ar";
  return metaObject(
    isArabic ? "الخدمات الطبية" : "Medical Services",
    isArabic
      ? "خدمات فحص ورعاية طبية متخصصة للإبل."
      : "Specialized medical and veterinary services for camels.",
    undefined,
    undefined,
    "/services/medical"
  );
}

export default async function MedicalServicesPage() {
  const locale = await getLocale();
  // An unreachable API must not 500 the page; an empty map reads as
  // "not disabled" below, so the page stays available.
  const settings = await fetchGeneralSettings(locale).catch(
    () => ({}) as Record<string, any>,
  );
  if (settings?.medical_service_web_enabled === false) notFound();

  const [bannersRes, data] = await Promise.all([
    getBannersByCategory("medical_services"),
    getMedicalServices(),
  ]);
  const banners = bannersRes?.data ?? [];
  return (
    <>
      <HeroSlider banners={banners} />
      <ClientMedicalServices data={data} />
    </>
  );
}
