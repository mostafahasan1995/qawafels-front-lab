export interface AuctionColor {
  id: string;
  name: string;
}

export interface AuctionCountry {
  id: number;
  name: string;
}

export interface AuctionService {
  id: string;
  name: string;
}

export interface FeesSetting {
  auction_listing_fee: string;
  auctioneer_fee: string;
  buyer_commission_percentage: string;
  offer_listing_fee: string;
  tax_percentage: string;
}

export interface AuctionConfigData {
  colors: AuctionColor[];
  /** Camel-only age categories from `ages=1` (same id + localized `name` shape as colors). */
  ages?: AuctionColor[];
  states?: any;
  countries: AuctionCountry[];
  additional_services: AuctionService[];
  fees_setting?: FeesSetting;
}
