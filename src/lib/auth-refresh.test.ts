import { describe, expect, it } from "vitest";
import type UserSession from "@/models/user-session";
import { mergeRefreshedSession, readAuthAction } from "./auth-refresh";

const session: UserSession = {
  id: 7,
  name: "User",
  email: null,
  phone: "123",
  email_verified_at: null,
  deleted_at: null,
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
  profile_complete: true,
  access_token: "old-token",
  token_type: "bearer",
  expires_in: 43200,
};

describe("readAuthAction", () => {
  it("reads supported actions", () => {
    expect(readAuthAction({ action: "REFRESH_TOKEN" })).toBe("REFRESH_TOKEN");
    expect(readAuthAction({ action: "LOGIN_REQUIRED" })).toBe(
      "LOGIN_REQUIRED",
    );
  });

  it("ignores missing or unknown actions", () => {
    expect(readAuthAction(null)).toBeNull();
    expect(readAuthAction({})).toBeNull();
    expect(readAuthAction({ action: "OTHER" })).toBeNull();
    expect(readAuthAction("REFRESH_TOKEN")).toBeNull();
  });
});

describe("mergeRefreshedSession", () => {
  it("replaces the token and merges refreshed user fields", () => {
    const result = mergeRefreshedSession(session, {
      access_token: "new-token",
      token_type: "Bearer",
      expires_in: 60,
      user: { id: 9, name: "New name", role: "admin" },
    });

    expect(result).toMatchObject({
      id: 9,
      name: "New name",
      role: "admin",
      phone: "123",
      access_token: "new-token",
      token_type: "Bearer",
      expires_in: 60,
    });
  });

  it("keeps existing token metadata when refresh omits it", () => {
    const result = mergeRefreshedSession(session, {
      access_token: "new-token",
    });

    expect(result).toMatchObject({
      access_token: "new-token",
      token_type: "bearer",
      expires_in: 43200,
    });
  });

  it("does not change the session without a new token", () => {
    expect(mergeRefreshedSession(session, {})).toBe(session);
    expect(mergeRefreshedSession(session, null)).toBe(session);
  });

  it("returns null when there is no current session", () => {
    expect(
      mergeRefreshedSession(null, { access_token: "new-token" }),
    ).toBeNull();
  });
});
