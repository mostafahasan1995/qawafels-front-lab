import { fetcher } from "@/utlis/fetcher";
import { endpoints } from "@/actions/api-endpoints";
import { BaseAPIResponse } from "@/models/global";

export type BannerCategory =
  | "home"
  | "medical_services"
  | "transport_services"
  | "products";

export async function getBannersByCategory(category: BannerCategory) {
  const qs = new URLSearchParams({ category });
  const path = `${endpoints.banners.index}?${qs.toString()}`;
  return fetcher<BaseAPIResponse<any[]>>(path, {
    method: "GET",
    disableAuth: true,
    cache: "no-store",
    // HeroSlider renders its translated fallback for an empty collection.
    fallback: { success: false, message: "", data: [] },
  });
}

/** Fetches banners for the home page (`category=home`). */
export async function getHomeBanners() {
  return getBannersByCategory("home");
}
