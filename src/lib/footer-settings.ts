import type { GeneralSettingsMap } from "@/lib/api";

/** Text set in the dashboard footer CMS, or the fallback when it is missing or blank. */
export function footerText(
  settings: GeneralSettingsMap | undefined,
  key: string,
  fallback: string,
): string {
  const value = settings?.[key];
  const text =
    typeof value === "string"
      ? value
      : typeof value === "number" || typeof value === "boolean"
        ? String(value)
        : "";
  return text.trim() ? text : fallback;
}

/** Registered business name and address, required on the site for Meta business verification. */
const LEGAL_DETAILS = {
  ataya_title: "bawabat qawafil alsahra Company For auctions",
  location: "RIYADH Al Qadisiyah Dist. Jabal Al Dhubyani",
} as const;

/**
 * Values stored in the dashboard (production and staging) before the legal
 * details were added. They count as "not changed yet", so the legal details
 * show until an admin saves a new value in the dashboard Footers screen.
 */
const UNCHANGED_VALUES: Record<keyof typeof LEGAL_DETAILS, string[]> = {
  ataya_title: ["منصة قوافل", "منصة بوابة قوافل الصحراء", "Qawafel Platform"],
  location: [
    "الرياض - المملكة العربية السعودية",
    "الرياض",
    "Riyadh - Saudi Arabia",
    "Riyadh",
  ],
};

/** The dashboard value once an admin changes it, otherwise the registered business detail. */
export function legalFooterText(
  settings: GeneralSettingsMap | undefined,
  key: keyof typeof LEGAL_DETAILS,
): string {
  const value = footerText(settings, key, "").trim();
  return !value || UNCHANGED_VALUES[key].includes(value)
    ? LEGAL_DETAILS[key]
    : value;
}
