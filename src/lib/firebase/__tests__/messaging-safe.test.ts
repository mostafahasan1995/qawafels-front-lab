// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FCM_TOKEN_STORAGE_KEY,
  getOrRequestFcmTokenSafe,
} from "../messaging";

vi.mock("../app", () => ({
  firebaseApp: { options: { projectId: "test-project" } },
}));

vi.mock("firebase/messaging", () => ({
  isSupported: vi.fn(async () => true),
  getMessaging: vi.fn(() => ({ __mock: true })),
  getToken: vi.fn(async () => "live-token"),
  onMessage: vi.fn(),
}));

function stubNotificationPermission(
  impl: () => Promise<string>,
): { callCount: () => number } {
  let calls = 0;
  const stub = {
    requestPermission: () => {
      calls += 1;
      return impl();
    },
  };
  Object.assign(window as any, { Notification: stub });
  Object.assign(globalThis as any, { Notification: stub });
  return { callCount: () => calls };
}

function stubServiceWorker() {
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      controller: {} as unknown as ServiceWorker,
      register: vi.fn(async () => ({
        active: { state: "activated" },
      })) as unknown as ServiceWorkerContainer["register"],
    },
  });
}

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("getOrRequestFcmTokenSafe", () => {
  it("never blocks verification when the permission prompt never resolves", async () => {
    // Root-cause regression: Notification.requestPermission() can hang
    // indefinitely (prompt dismissed by the browser, shown behind the modal...),
    // which used to freeze the OTP submit spinner forever.
    stubNotificationPermission(() => new Promise<string>(() => {}));

    const startedAt = Date.now();
    const result = await getOrRequestFcmTokenSafe(50);
    const elapsed = Date.now() - startedAt;

    expect(result).toEqual({ token: null, reason: "timeout_or_error" });
    expect(elapsed).toBeLessThan(3000);
  });

  it("returns the stored token immediately without prompting again", async () => {
    const permission = stubNotificationPermission(() =>
      Promise.resolve("granted"),
    );
    window.localStorage.setItem(
      FCM_TOKEN_STORAGE_KEY,
      JSON.stringify({ token: "stored-token", deviceType: "web" }),
    );

    const result = await getOrRequestFcmTokenSafe(50);

    expect(result).toEqual({ token: "stored-token", reason: "stored" });
    expect(permission.callCount()).toBe(0);
  });

  it("resolves with a freshly issued token when the browser cooperates", async () => {
    stubNotificationPermission(() => Promise.resolve("granted"));
    stubServiceWorker();

    const result = await getOrRequestFcmTokenSafe(2000);

    expect(result).toEqual({ token: "live-token", reason: "granted" });
    expect(
      window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY),
    ).toContain("live-token");
  });

  it("reports a denied permission without throwing", async () => {
    stubNotificationPermission(() => Promise.resolve("denied"));

    const result = await getOrRequestFcmTokenSafe(2000);

    expect(result.token).toBeNull();
    expect(result.reason).toBe("denied");
  });

  it("returns a null token instead of throwing when the live request fails", async () => {
    stubNotificationPermission(() => Promise.reject(new Error("boom")));

    const result = await getOrRequestFcmTokenSafe(2000);

    expect(result).toEqual({ token: null, reason: "timeout_or_error" });
  });
});
