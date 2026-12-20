import Hero from "@/components/annaulMazad/Hero";
import LiveAuction from "@/components/annaulMazad/LiveAuction";
import HowToParticipate from "@/components/annaulMazad/HowToParticipate";
import Schedule from "@/components/annaulMazad/Schedule";
import { metaObject } from "@/config/site.config";
import { getLocale, getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const locale = await getLocale();
  const t = await getTranslations({
    locale,
    namespace: "ANNUAL_AUCTIONS_SHARING_PAGE",
  });
  return metaObject(
    t("meta_title"),
    t("meta_description"),
    undefined,
    undefined,
    "/annual-auctions/sharing",
  );
}

export default function AnnualSharingAuctionPage() {
  return (
    <div className="bg-[#FBF9F6] text-slate-800">
      <Hero />
      <LiveAuction />
      <HowToParticipate />
      <Schedule />
    </div>
  );
}
