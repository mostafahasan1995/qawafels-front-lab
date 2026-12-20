import { describe, expect, it } from "vitest";
import { footerText, legalFooterText } from "./footer-settings";

const LEGAL_NAME = "bawabat qawafil alsahra Company For auctions";
const LEGAL_ADDRESS = "RIYADH Al Qadisiyah Dist. Jabal Al Dhubyani";

describe("footerText", () => {
  it("uses the text set in the dashboard", () => {
    expect(
      footerText({ ataya_description: "وصف المنصة" }, "ataya_description", "fixed"),
    ).toBe("وصف المنصة");
  });

  it("falls back when the value is missing, blank or not text", () => {
    expect(footerText(undefined, "ataya_description", "fixed")).toBe("fixed");
    expect(footerText({}, "ataya_description", "fixed")).toBe("fixed");
    expect(footerText({ ataya_description: "  " }, "ataya_description", "fixed")).toBe("fixed");
    expect(footerText({ ataya_description: null }, "ataya_description", "fixed")).toBe("fixed");
    expect(
      footerText({ ataya_description: { id: 1, url: "/logo.png" } }, "ataya_description", "fixed"),
    ).toBe("fixed");
  });
});

describe("legalFooterText", () => {
  it("shows the registered name and address while the dashboard still has the old values", () => {
    for (const title of ["منصة قوافل", "منصة بوابة قوافل الصحراء", "Qawafel Platform"]) {
      expect(legalFooterText({ ataya_title: title }, "ataya_title")).toBe(LEGAL_NAME);
    }
    for (const location of ["الرياض - المملكة العربية السعودية", "الرياض", "Riyadh - Saudi Arabia", "Riyadh"]) {
      expect(legalFooterText({ location }, "location")).toBe(LEGAL_ADDRESS);
    }
  });

  it("shows the registered details when the dashboard value is missing or blank", () => {
    expect(legalFooterText(undefined, "ataya_title")).toBe(LEGAL_NAME);
    expect(legalFooterText({ location: " " }, "location")).toBe(LEGAL_ADDRESS);
  });

  it("shows a new value once an admin changes it in the dashboard", () => {
    expect(legalFooterText({ ataya_title: "شركة بوابة قوافل الصحراء للمزادات" }, "ataya_title")).toBe(
      "شركة بوابة قوافل الصحراء للمزادات",
    );
    expect(legalFooterText({ location: "الرياض، حي القادسية" }, "location")).toBe(
      "الرياض، حي القادسية",
    );
  });
});
