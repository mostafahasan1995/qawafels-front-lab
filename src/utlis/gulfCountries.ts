/**
 * Countries allowed inside user-facing country selectors: Saudi Arabia plus the
 * rest of the GCC (Gulf) states. Every other country is hidden from the dropdowns.
 *
 * The reference-data API only exposes a localized `name` (no ISO code), so we
 * match tolerant Arabic/English name variants after normalizing diacritics,
 * alef/hamza forms and whitespace.
 */

export interface CountryLike {
  id: string | number;
  name: string;
  nameEn?: string | null;
}

function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function normalizeLatin(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim();
}

const ARABIC_GULF_KEYWORDS = [
  "السعوديه",
  "سعود",
  "الامارات",
  "امارات",
  "الكويت",
  "كويت",
  "قطر",
  "البحرين",
  "بحرين",
  "عمان",
].map(normalizeArabic);

const LATIN_GULF_KEYWORDS = [
  "saudi",
  "saudi arabia",
  "kingdom of saudi arabia",
  "uae",
  "emirates",
  "united arab emirates",
  "kuwait",
  "qatar",
  "bahrain",
  "oman",
];

function isGulfName(value: string | null | undefined): boolean {
  if (!value) return false;

  const arabic = normalizeArabic(value);
  if (ARABIC_GULF_KEYWORDS.some((keyword) => arabic.includes(keyword))) {
    return true;
  }

  const latin = ` ${normalizeLatin(value)} `;
  return LATIN_GULF_KEYWORDS.some(
    (keyword) => latin.includes(` ${keyword} `),
  );
}

/** True when the country is one of the GCC/Gulf states we keep visible. */
export function isGulfCountry(country: CountryLike | string): boolean {
  if (typeof country === "string") return isGulfName(country);
  return isGulfName(country.name) || isGulfName(country.nameEn);
}

/** Keeps only Saudi Arabia and the rest of the Gulf countries. */
export function filterGulfCountries<T extends CountryLike>(
  countries: T[] | undefined | null,
): T[] {
  if (!Array.isArray(countries)) return [];
  return countries.filter((country) => isGulfCountry(country));
}
