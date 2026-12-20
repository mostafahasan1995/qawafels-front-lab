"use server";

import { fetcher } from "@/utlis/fetcher";
import type { AuctionConfigData } from "@/models/auctionConfig";
import { applyCamelAgesReferenceParam } from "@/lib/camelAnimalAge";

interface AuctionConfigResponse {
  success: boolean;
  message: string;
  data: AuctionConfigData;
}

const EMPTY_AUCTION_CONFIG: AuctionConfigData = {
  colors: [],
  ages: [],
  states: [],
  countries: [],
  additional_services: [],
};

export async function getAuctionConfig(animalType: "camel") {
  const params = new URLSearchParams({
    countries: "1",
    additional_services: "1",
    animal_type: animalType,
    colors: "1",
    fees_setting: "1",
  });
  applyCamelAgesReferenceParam(params, animalType);

  const res = await fetcher<AuctionConfigResponse>(
    `/user/config/reference-data?${params.toString()}`,
    {
      method: "GET",
      fallback: {
        success: false,
        message: "",
        data: EMPTY_AUCTION_CONFIG,
      },
    },
  );

  return res.data;
}
