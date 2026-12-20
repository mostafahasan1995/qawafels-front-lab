"use client";

import ClientAuctionsPage from "@/(pages)/mazadat-list/page";

export default function CamelAuctionsClientPage({
  initialData,
  config,
}: {
  initialData: any;
  config: any;
}) {
  return (
    <ClientAuctionsPage
      initialData={initialData}
      config={config}
      animalType="camel"
    />
  );
}
