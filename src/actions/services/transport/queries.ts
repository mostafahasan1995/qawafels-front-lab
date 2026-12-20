"use server";

import { fetcher } from "@/utlis/fetcher";
import { BaseAPIResponse } from "@/models/global";

import { endpoints } from "@/actions/api-endpoints";

const emptyServicesPage = () => ({
  success: false,
  message: "",
  data: {
    data: [],
    meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 },
  },
});

export async function getTransportServices(filters?: any) {
  const query = new URLSearchParams();

  if (filters?.page) query.append("page", String(filters.page));
  if (filters?.per_page) query.append("per_page", String(filters.per_page));
  if (filters?.category) query.append("category", filters.category);
  if (filters?.transport_type)
    query.append("transport_type", filters.transport_type);
  if (filters?.search) query.append("search", filters.search);

  const url = `${endpoints.services.trasnport}?${query.toString()}`;

  return await fetcher<BaseAPIResponse<any>>(url, {
    cache: "no-store",
    fallback: emptyServicesPage,
  });
}
