"use client";

import ClientAuctionPage from "@/(pages)/autionClient/AuctionClient";

export default function CamelsClientPage({
  initialData,
  config,
}: {
  initialData: any;
  config: any;
}) {
  return (
    <ClientAuctionPage
      item={initialData}
      onAuctionClosed={undefined}
    />
  );
}
