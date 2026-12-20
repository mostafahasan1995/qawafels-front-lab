"use client";

export type AuctionId = string | number;

export interface AuctionMediaAsset {
  id?: AuctionId | null;
  url?: string | null;
}

export interface AuctionMediaFiles {
  main_image?: AuctionMediaAsset | null;
  additional_images?: AuctionMediaAsset[] | null;
  medical_exam_certificate?: AuctionMediaAsset | string | null;
  info_certificate?: AuctionMediaAsset | string | null;
  owner_document?: AuctionMediaAsset | string | null;
  video?: AuctionMediaAsset | string | null;
}

export interface AuctionPartySummary {
  id?: AuctionId | null;
  name?: string | null;
  phone?: string | null;
  country?: string | null;
  state?: string | null;
  paddle_number?: string | number | null;
  paddle_unique_id?: string | null;
  paddleUniqueId?: string | null;
  paddleNumber?: string | number | null;
}

export interface AuctionOwnerReviewSummary {
  avg?: number | string | null;
  count?: number | string | null;
}

export type AnimalVaccinationStatusApi =
  | "vaccinated"
  | "unvaccinated"
  | "unsure"
  | "unknown"
  | string;

export interface AuctionAnimalDetails {
  id?: string | null;
  animal_color?: string | null;
  /** Camel: age category id in payloads; optional on camel_group. */
  animal_age_id?: string | number | null;
  /** Camel: localized display from API detail/show. */
  animal_age?: string | number | Record<string, unknown> | null;
  name?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  mother_father_name?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  breed?: string | null;
  height?: string | number | null;
  type?: string | null;
  /** @deprecated rollout — prefer `vaccination_status` */
  is_pregnant?: boolean | null;
  vaccination_status?: AnimalVaccinationStatusApi | null;
  count?: string | number | null;
}

export interface AuctionVideoItem {
  id?: AuctionId | null;
  url?: string | null;
}

export interface AuctionWinningBid {
  amount?: string | number | null;
}

export interface AuctionLastBid {
  amount?: string | number | null;
  purchasing_date?: string | null;
  user?: AuctionPartySummary | null;
}

export interface AuctionInfoFinalBid {
  final_bid_amount?: string | number | null;
}

export interface AuctionFeesSetting {
  buyer_commission_percentage?: string | number | null;
}

export interface AuctionType {
  id: AuctionId;
  unique_id?: string | null;
  hide_owner?: boolean;
  is_owner?: boolean | null;
  animal_type?: "camel" | string | null;
  title?: string | null;
  description?: string | null;
  auction_start_time?: string | null;
  auction_end_time?: string | null;
  auction_start_datetime?: string | null;
  auction_end_datetime?: string | null;
  auction_start_date?: string | null;
  auction_end_date?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  auction_state?: string | null;
  auction_type?: string | null;
  status?: string | null;
  is_group?: boolean | null;
  starting_price?: string | number | null;
  market_entry_price?: string | number | null;
  owner?: AuctionPartySummary | null;
  owner_name?: string | null;
  owner_review_summary?: AuctionOwnerReviewSummary | null;
  created_by?: AuctionPartySummary | null;
  state?: string | null;
  country?: string | null;
  /** Listing coordinates when provided by the API */
  lat?: string | number | null;
  lng?: string | number | null;
  videos?: Array<AuctionVideoItem | string> | null;
  media_files?: AuctionMediaFiles | null;
  camel?: AuctionAnimalDetails | null;
  camel_group?: AuctionAnimalDetails | null;
  animal?: AuctionAnimalDetails | null;
  paddle_number?: string | number | null;
  paddle_unique_id?: string | null;
  paddle_price?: string | number | null;
  can_buy_paddle?: boolean | null;
  can_send_offer?: boolean | null;
  can_edit_status?: boolean | null;
  can_edit_details?: boolean | null;
  can_send_offer_until?: string | null;
  purchase_offer_deadline?: string | null;
  purchase_offer_deadline_at?: string | null;
  offer_deadline?: string | null;
  offer_end_date?: string | null;
  offer_end_at?: string | null;
  offers_end_at?: string | null;
  close_reason?: string | null;
  reason?: string | null;
  purchase_date?: string | null;
  sold_at?: string | null;
  withdrawn_at?: string | null;
  closed_at?: string | null;
  /** When the auction listing was created (API `created_at`) */
  created_at?: string | null;
  updated_at?: string | null;
  final_price?: string | number | null;
  sold_price?: string | number | null;
  last_price?: string | number | null;
  current_price?: string | number | null;
  current_bid?: string | number | null;
  highest_bid?: string | number | null;
  winning_bid?: AuctionWinningBid | null;
  last_bid?: AuctionLastBid | null;
  info_final_bid?: AuctionInfoFinalBid | null;
  fees_setting?: AuctionFeesSetting | null;
  buyer_commission_percentage?: string | number | null;
  buyer_commission?: string | number | null;
  commission_percentage?: string | number | null;
  commissionPercentage?: string | number | null;
  is_favorite?: boolean | null;
  isFavorite?: boolean | null;
  winner_user?: AuctionPartySummary | null;
  winner_name?: string | null;
  winner?: AuctionPartySummary | null;
  highest_bidder_name?: string | null;
  highest_bidder?: AuctionPartySummary | null;
  winner_paddle_unique_id?: string | null;
  winner_paddle_uniqueId?: string | null;
  winner_paddle_number?: string | number | null;
  highest_bidder_paddle_unique_id?: string | null;
  highest_bidder_paddle_uniqueId?: string | null;
  highest_bidder_paddle_number?: string | number | null;
  final_bid_amount?: string | number | null;
}

export type AuctionItem = AuctionType;

