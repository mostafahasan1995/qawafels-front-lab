import { expect, it } from "vitest";
import { requiresProfileCompletion } from "./login-profile";
it("new or incomplete email accounts must complete their profile", () => {
  expect(
    requiresProfileCompletion({ profile_complete: false, phone: null }),
  ).toBe(true);
  expect(
    requiresProfileCompletion({ profile_complete: true, phone: null }),
  ).toBe(true);
  expect(requiresProfileCompletion(undefined)).toBe(true);
  expect(requiresProfileCompletion({ phone: "+963994511154" })).toBe(true);
});
it("completed returning accounts bypass onboarding", () => {
  expect(
    requiresProfileCompletion({
      profile_complete: true,
      phone: "+963994511154",
    }),
  ).toBe(false);
});
