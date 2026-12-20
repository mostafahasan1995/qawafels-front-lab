import { afterEach, describe, expect, it, vi } from "vitest";
import { ARAB_COUNTRY_CODES, detectLoginCountry } from "./login-country";
import { filterArabCountries } from "./arab-country-names";

afterEach(() => vi.unstubAllGlobals());
describe("registration country detection", () => {
  it("accepts Arab countries and excludes world/GCC-only leakage", () => {
    expect(ARAB_COUNTRY_CODES.size).toBe(22);
    expect(filterArabCountries([
      { name: "المملكة العربية السعودية" }, { name: "Syria" },
      { name: "Egypt" }, { name: "United States" }, { name: "ألمانيا" },
    ])).toHaveLength(3);
  });
  it("normalises the detected ISO country", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({success: true, country_code: "EG"}) }));
    expect(await detectLoginCountry(new AbortController().signal)).toBe("eg");
  });
  it("does not guess Saudi Arabia when the lookup fails or is outside the list", async () => {
    const fetch = vi.fn().mockResolvedValueOnce({ok: true, json: async () => ({success: true, country_code: "US"})}).mockRejectedValueOnce(new Error("offline"));
    vi.stubGlobal("fetch", fetch);
    expect(await detectLoginCountry(new AbortController().signal)).toBeNull();
    expect(await detectLoginCountry(new AbortController().signal)).toBeNull();
  });
});
