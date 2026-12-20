"use client";

import AuctionClient from "@/(pages)/autionClient/AuctionClient";

export default function OfferClient({ item }: { item: any }) {
  return <AuctionClient item={item} listingType="offer" />;
}
