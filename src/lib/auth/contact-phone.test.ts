import { describe, expect, it } from "vitest";
import { normalizeContactPhone } from "./contact-phone";
describe("contact phone normalization", () => {
  it("normalizes local, international and Arabic digits to the same identity", () => {
    for (const value of [
      "0994511154",
      "994511154",
      "+9630994511154",
      "00963994511154",
      "٠٩٩٤٥١١١٥٤",
    ]) {
      expect(normalizeContactPhone(value, "963")).toBe("+963994511154");
    }
    expect(normalizeContactPhone("01012345678", "20")).toBe("+201012345678");
    expect(normalizeContactPhone("0512345678", "966")).toBe("+966512345678");
  });
  it("rejects invalid numbers and mismatched country prefixes", () => {
    for (const value of ["", "123", "bad", "+20512345678"])
      expect(normalizeContactPhone(value, "963")).toBe("");
  });
});
