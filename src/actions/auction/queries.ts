"use server";

import { fetcher } from "@/utlis/fetcher";

export interface AuctionsResponse {
  data: any[];
  meta: {
    path: string;
    per_page: number;
    next_cursor: string | null;
    prev_cursor: string | null;
  };
}

const emptyPaginatedApiResponse = () => ({
  data: {
    data: [],
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 12,
      next_cursor: null,
      prev_cursor: null,
    },
  },
});
export async function getAuctions({
  page = 1,
  cursor,
  per_page = 12,
  filters = {},
}: {
  page?: number;
  cursor?: string | null;
  per_page?: number;
  filters?: Record<string, any>;
}) {
  const params = new URLSearchParams();
  params.set("animal_type", "camel");
  params.set("per_page", String(per_page));

  if (cursor) params.set("cursor", cursor);
  else params.set("page", String(page));

  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value !== undefined && value !== null) {
      // تحقق من العمر
      if (
        (key === "age_from" || key === "age_to") &&
        ((filters.age_from && !filters.age_to) ||
          (!filters.age_from && filters.age_to))
      ) {
        continue;
      }
      params.append(key, String(value));
    }
  }

  const json = await fetcher<any>(`/user/auctions?${params.toString()}`, {
    method: "GET",
    cache: "no-store",
    fallback: emptyPaginatedApiResponse,
  });

  return {
    data: json.data?.data || [],
    meta: json.data?.meta || {},
  };
}

export async function getCamelOffers({
  page = 1,
  cursor,
  per_page = 12,
  filters = {},
}: {
  page?: number;
  cursor?: string | null;
  per_page?: number;
  filters?: Record<string, any>;
}) {
  const params = new URLSearchParams();
  params.set("per_page", String(per_page));
  params.set("animal_type", "camel");
  if (cursor) params.set("cursor", cursor);
  else params.set("page", String(page));

  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value !== undefined && value !== null) {
      params.append(key, String(value));
    }
  }

  const queryString = params.toString();

  try {
    const json = await fetcher<any>(`/user/dashboard/offers?${queryString}`, {
      method: "GET",
      cache: "no-store",
    });

    return {
      data: json.data?.data || [],
      meta: json.data?.meta || {},
    };
  } catch {
    const json = await fetcher<any>(`/user/offers?${queryString}`, {
      method: "GET",
      cache: "no-store",
      fallback: emptyPaginatedApiResponse,
    });

    return {
      data: json.data?.data || [],
      meta: json.data?.meta || {},
    };
  }
}
export async function getSingleAuctionById(id: string) {
  try {
    const json = await fetcher<any>(`/user/single-auctions/${id}`);
    return json?.data || null;
  } catch (err) {
    console.error("❌ خطأ في API (single auction details):", err);
    return null;
  }
}

export async function getAuctionById(id: string) {
  type AuctionResponse = {
    success: boolean;
    message: string;
    data: any;
  };

  try {
    const json = await fetcher<AuctionResponse>(`/user/auctions/${id}`, {
      method: "GET",
      next: { revalidate: 0 },
    });

    return json?.data || null;
  } catch (err) {
    console.error("❌ خطأ في API (auction details):", err);
    return null;
  }
}

export async function getOfferById(id: string) {
  try {
    const json = await fetcher<any>(`/user/offers/${id}`, {
      method: "GET",
      next: { revalidate: 0 },
    });

    return json?.data || null;
  } catch (err) {
    console.error("❌ خطأ في API (offer details):", err);
    return null;
  }
}
