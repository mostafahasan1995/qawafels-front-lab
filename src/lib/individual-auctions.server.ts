import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { fetchGeneralSettings } from "./api";

/** Public routes follow the same setting as navigation and listing cards. */
export async function requireIndividualAuctionsVisible() {
  const locale = await getLocale();
  const settings = await fetchGeneralSettings(locale).catch(() => null);
  if (settings?.individual_auctions_web_enabled === false) {
    redirect(`/${locale}/annual-auctions`);
  }
}
