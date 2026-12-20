/** Arab League members; shared by both language versions of the login picker. */
export const ARAB_COUNTRY_CODES = new Set([
  "sa", "ae", "bh", "kw", "om", "qa", "ye", "jo", "ps", "lb", "sy",
  "iq", "eg", "sd", "ly", "tn", "dz", "ma", "mr", "so", "dj", "km",
]);

/** A failed lookup must not block login or override a manually selected country. */
export async function detectLoginCountry(signal: AbortSignal): Promise<string | null> {
  try {
    const response = await fetch("https://ipwho.is/", {
      signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) return null;
    const data = await response.json();
    const country = typeof data.country_code === "string" ? data.country_code.toLowerCase() : "";
    return data.success === true && ARAB_COUNTRY_CODES.has(country) ? country : null;
  } catch {
    return null;
  }
}
