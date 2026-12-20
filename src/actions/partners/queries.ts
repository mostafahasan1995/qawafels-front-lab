import { fetcher } from "@/utlis/fetcher";
import { endpoints } from "@/actions/api-endpoints";
import { BaseAPIResponse } from "@/models/global";

export async function getHomePartners() {
  return fetcher<BaseAPIResponse<any[]>>(endpoints.home.partners, {
    next: { revalidate: 0 },
    disableAuth: true,
    fallback: { success: false, message: "", data: [] },
  });
}
