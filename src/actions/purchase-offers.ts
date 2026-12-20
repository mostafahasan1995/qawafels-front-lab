"use server";

import { fetcher } from "@/utlis/fetcher";

export interface PurchaseOfferAnimal {
  type_animal: string;
  unique_id?: string;
  name?: string;
  title?: string;
  count?: string;
  breed?: string;
  group_order?: string;
  father_name?: string;
  mother_name?: string;
  mother_father_name?: string;
  date_of_birth?: string | null;
  count_single_auctions?: string;
  main_image?: {
    id: number;
    url: string;
  };
}

export interface PurchaseOffer {
  id: string;
  unique_id: string;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  animal_type: "camel";
  deposit_amount: string;
  auction_price: string;
  full_amount: string;
  created_at: string;
  buyer: {
    name: string;
    phone: string;
  };
  seller: {
    name: string;
    phone: string;
  };
  animal: PurchaseOfferAnimal;
  auction: {
    id?: string;
    auction_group_id?: string;
    group_auction_id?: string;
    type_auction: string;
  };
}

interface PurchaseOffersResponse {
  success: boolean;
  message: string;
  data: {
    data: PurchaseOffer[];
    links: {
      first: string | null;
      last: string | null;
      prev: string | null;
      next: string | null;
    };
    meta: {
      path: string;
      per_page: number;
      next_cursor: string | null;
      prev_cursor: string | null;
    };
  };
}

export interface PurchaseOffersFilters {
  per_page?: number;
  search?: string;
  status?: "pending" | "accepted" | "rejected" | "cancelled";
  animal_type?: "camel";
  actor_type?: "seller" | "buyer";
  cursor?: string;
}

export async function getPurchaseOffers(filters: PurchaseOffersFilters = {}) {
  const params = new URLSearchParams();

  if (filters.per_page) params.set("per_page", String(filters.per_page));
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.animal_type) params.set("animal_type", filters.animal_type);
  if (filters.actor_type) params.set("actor_type", filters.actor_type);
  if (filters.cursor) params.set("cursor", filters.cursor);

  const query = params.toString();
  const url = `/user/dashboard/auction-purchase-offers${query ? `?${query}` : ""}`;

  const res = await fetcher<PurchaseOffersResponse>(url, {
    method: "GET",
    next: { revalidate: 0 },
  });

  return res;
}

export interface CreatePurchaseOfferData {
  auction_type: "normal" | "group";
  auction_id: string;
  full_amount: number;
}

export async function createPurchaseOffer(data: CreatePurchaseOfferData) {
  const res = await fetcher<{
    success: boolean;
    message: string;
    data?: PurchaseOffer;
  }>("/user/dashboard/auction-purchase-offers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return res;
}

export interface UpdatePurchaseOfferData {
  status?: "accepted" | "rejected" | "cancelled";
  full_amount?: number;
}

export async function updatePurchaseOffer(
  id: string,
  data: UpdatePurchaseOfferData,
) {
  const res = await fetcher<{
    success: boolean;
    message: string;
    data?: PurchaseOffer;
  }>(`/user/dashboard/auction-purchase-offers/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

  return res;
}
