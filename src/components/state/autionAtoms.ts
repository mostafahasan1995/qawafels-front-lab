"use client";
import { atom } from "jotai";
import { toMoneyNumber } from "@/lib/moneyParse";
import { atomWithStorage } from "jotai/utils";
import type { AuctionConfigData } from "@/models/auctionConfig";
import { RESET } from "jotai/utils";
import { DEFAULT_MAP_LAT, DEFAULT_MAP_LNG } from "@/lib/mapDefaults";
import type { VaccinationStatusValue } from "@/lib/animalVaccinationStatus";

export const stepAtom = atom(1);
export const maxStep = 9;

export type AuctionForm = {
  platform: "camel" | "";
  auction_type?: "electronic" | "live" | "annual";
  country_id?: string;
  animal_type?: "camel" | "";
  title?: string;
  files?: {
    id?: number;
    collection_name: string;
    url: string;
    localId?: string;
    uploading?: boolean;
    name?: string;
    type?: string;
  }[];
  father_name?: string;
  auction_end_time?: string;
  mother_name?: string;
  mother_father_name?: string;
  state_id?: string;
  is_group?: boolean;
  auction_start_time?: string;

  camelMode?: "individual" | "group";
  camelsCount?: number;
  additional_services?: string[];
  extrasIds?: string[];
  offer: "fixed" | "auction";
  fixedPrice?: number;
  deposit?: number;
  type?: string;
  custom_services?: string[];
  terms: boolean;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  nm?: string;
  breed?: string;
  gender?: "male" | "female";
  date_of_birth?: string | null;
  color?: string;
  colorId?: string;
  shortDesc?: string;
  fatherName?: string;
  motherName?: string;
  motherFatherName?: string;

  vaccination_status?: VaccinationStatusValue;
  isNageh?: boolean;
  starting_price?: number;
  market_entry_price?: number;

  country?: string;
  city?: string;
  district?: string;
  animal_color_id?: string;
  /** Camel-only: reference `ages` option id (create/update payload `camel.animal_age_id`). */
  animal_age_id?: string;
  pay?: "wallet" | "card";
  ownerName?: string;
  ownerPhone?: string;
  ownerStateId?: string;
  medicalCert?: File;
  animalInfoCert?: File;
  ownerDoc?: File;
  mainImg?: File;
  videoLinks: string[];
  unavailableTimes?: string[];
  createdId?: string;
  group_auction_id?: string;
  lat?: number;
  lng?: number;
};

export const defaultForm: AuctionForm = {
  platform: "",
  country_id: "",
  auction_end_time: "",
  endDate: "",
  endTime: "",

  files: [],
  state_id: "",
  animal_type: "",
  animal_color_id: "",
  animal_age_id: "",
  auction_type: undefined,

  is_group: false,
  custom_services: [],
  camelMode: "individual",
  offer: "fixed",
  terms: false,
  videoLinks: [""],
  unavailableTimes: [],
  country: "السعودية",
  city: "",
  district: "",
  starting_price: undefined,
  market_entry_price: undefined,
  group_auction_id: undefined,
  lat: DEFAULT_MAP_LAT,
  lng: DEFAULT_MAP_LNG,
};

export const formAtom = atomWithStorage<AuctionForm>(
  "ataya_auction_form",
  defaultForm,
);

export const computedFeeAtom = atom((get) => {
  const form = get(formAtom);
  const config = get(auctionConfigAtom);
  const fees = config?.fees_setting;
  if (form.offer === "fixed") {
    return fees ? toMoneyNumber(fees.offer_listing_fee, 0) : 0;
  }
  return fees ? toMoneyNumber(fees.auction_listing_fee, 0) : 0;
});

export const auctionAnimalTypeAtom = atom<"camel" | null>(null);
export const auctionConfigAtom = atomWithStorage<AuctionConfigData | null>(
  "ataya_auction_config",
  null,
);
export const auctionConfigLoadingAtom = atom<boolean>(false);
export const auctionConfigErrorAtom = atom<string | null>(null);

// Track if form has unsaved changes (for navigation warning)
export const formDirtyAtom = atom<boolean>(false);

// Track background video uploads in progress
export const videoUploadingAtom = atom<boolean>(false);

export const resetAuctionAtoms = (set: any) => {
  set(stepAtom, 1);
  set(formAtom, RESET);
  set(auctionConfigAtom, RESET);
  set(auctionConfigLoadingAtom, false);
  set(auctionConfigErrorAtom, null);
  set(auctionAnimalTypeAtom, null);
  set(formDirtyAtom, false);
  set(videoUploadingAtom, false);
  // Clean up localStorage
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("ataya_auction_config");
  }
};
