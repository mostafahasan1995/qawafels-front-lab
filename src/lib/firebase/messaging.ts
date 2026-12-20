import { firebaseApp } from "./app";
import { withTimeout } from "@/utlis/withTimeout";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type MessagePayload,
  type Messaging,
} from "firebase/messaging";
import type { FirebaseOptions } from "firebase/app";

export const FCM_TOKEN_STORAGE_KEY = "qawafel_fcm_token";

export type DeviceType = "android" | "ios" | "web" | "unknown";

type StoredFcmToken = {
  token: string;
  deviceType: DeviceType;
  updatedAt?: string;
};

type MessagingInit = {
  messaging: Messaging;
  registration: ServiceWorkerRegistration;
} | null;

let messagingInitPromise: Promise<MessagingInit> | null = null;

const detectDeviceType = (): DeviceType => {
  if (typeof navigator === "undefined") return "unknown";

  const ua = navigator.userAgent.toLowerCase();
  const platform = navigator.platform?.toLowerCase() || "";

  if (ua.includes("android")) return "android";

  const isiOSDevice =
    /iphone|ipad|ipod/.test(ua) ||
    (platform === "macintel" && (navigator as any).maxTouchPoints > 1);

  if (isiOSDevice) return "ios";

  return "web";
};

const buildSwScript = (config: FirebaseOptions) => `
  /* eslint-disable no-undef */
  importScripts("https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging-compat.js");

  const firebaseConfig = ${JSON.stringify(config)};

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  const messaging = firebase.messaging();

  messaging.onBackgroundMessage(function (payload) {
    const title =
      (payload.notification && payload.notification.title) ||
      "New notification from Qawafel";
    const options = {
      body: (payload.notification && payload.notification.body) || "",
      icon: (payload.notification && payload.notification.icon) || "/logo.png",
      data: payload.data,
    };

    self.registration.showNotification(title, options);
  });
`;

const registerInlineServiceWorker = async (
  config: FirebaseOptions,
): Promise<ServiceWorkerRegistration | null> => {
  try {
    const swBlob = new Blob([buildSwScript(config)], {
      type: "text/javascript",
    });
    const swUrl = URL.createObjectURL(swBlob);
    console.log("[firebase] Registering inline service worker.");
    const registration = await navigator.serviceWorker.register(swUrl, {
      scope: "/",
    });
    // Clean up blob URL to avoid leaks
    setTimeout(() => URL.revokeObjectURL(swUrl), 0);
    console.log("[firebase] Inline service worker registered.");
    return registration;
  } catch (error) {
    console.error("[firebase] Inline service worker registration failed", error);
    return null;
  }
};

const ensureMessaging = async (): Promise<MessagingInit> => {
  if (typeof window === "undefined") return null;

  if (!("serviceWorker" in navigator)) {
    console.info("[firebase] Service workers not supported in this browser.");
    return null;
  }

  const supported = await isSupported().catch(() => false);
  if (!supported) {
    console.info("[firebase] Messaging is not supported in this environment.");
    return null;
  }

  if (!messagingInitPromise) {
    messagingInitPromise = (async () => {
      const firebaseConfig = firebaseApp.options as FirebaseOptions;
      const swUrlBase = "/firebase-messaging-sw.js";
      const versioned = `${swUrlBase}?v=3`;
      let registration: ServiceWorkerRegistration | null = null;

      const tryRegister = async (url: string) => {
        console.log("[firebase] Registering service worker at:", url);
        return navigator.serviceWorker.register(url, { scope: "/" });
      };

      // Use file-based service worker (blob URLs are not supported in modern browsers)
      try {
        registration = await tryRegister(versioned);
        console.log("[firebase] Service worker registered (versioned).");
      } catch (error) {
        console.error(
          "[firebase] Failed to register versioned service worker; retrying without query.",
          error,
        );
        registration = await tryRegister(swUrlBase).catch((err) => {
          console.error(
            "[firebase] Failed to register fallback service worker",
            err,
          );
          return null;
        });
      }

      if (!registration) {
        console.error("[firebase] Service worker registration failed.");
        return null;
      }

      // Wait for the service worker to become active
      console.log("[firebase] Service worker state:", registration.active?.state || "not active yet");
      
      // Give it a moment to become active, or use the controller
      let attempts = 0;
      while (!navigator.serviceWorker.controller && attempts < 5) {
        console.log("[firebase] Waiting for service worker controller...");
        await new Promise(resolve => setTimeout(resolve, 200));
        attempts++;
      }
      
      const messaging = getMessaging(firebaseApp);
      console.log("[firebase] Messaging instance created");
      return { messaging, registration };
    })().catch((error) => {
      console.error("[firebase] Failed to initialize messaging", error);
      return null;
    });
  }

  return messagingInitPromise;
};

export const requestFcmToken = async () => {
  console.log("[firebase] requestFcmToken: start");
  const deviceType = detectDeviceType();

  if (typeof window === "undefined") {
    console.warn("[firebase] Server-side; cannot request token.");
    return { token: null, reason: "server" as const, deviceType };
  }

  const vapidKey =
    process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
    "BF_fk8VuaX-TqUZVcjDRS84qaUJOfuPtKGC0xlXRB4GQW2KHT0bT1Mhgk6Aa0RO6vEoZ-c0LZyAzwVw7UX3MhEE";
  console.log("[firebase] VAPID key present:", !!vapidKey);
  if (!vapidKey) {
    console.warn(
      "[firebase] Missing NEXT_PUBLIC_FIREBASE_VAPID_KEY; push will not register.",
    );
    return {
      token: null,
      reason: "missing_vapid_key" as const,
      deviceType,
    };
  }

  if (!("Notification" in window)) {
    console.info("[firebase] Notifications are not supported in this browser.");
    return {
      token: null,
      reason: "notifications_not_supported" as const,
      deviceType,
    };
  }

  console.log("[firebase] Requesting notification permission...");
  const permission = await Notification.requestPermission();
  console.log("[firebase] Notification permission result:", permission);
  if (permission !== "granted") {
    console.info(`[firebase] Notification permission: ${permission}`);
    return { token: null, reason: permission as any, deviceType };
  }

  console.log("[firebase] Ensuring messaging setup...");
  const setup = await ensureMessaging();
  if (!setup) {
    console.error("[firebase] Messaging not available after ensureMessaging");
    return {
      token: null,
      reason: "messaging_not_available" as const,
      deviceType,
    };
  }

  console.log("[firebase] Getting FCM token...");
  const token = await getToken(setup.messaging, {
    vapidKey,
    serviceWorkerRegistration: setup.registration,
  }).catch((error: any) => {
    console.error("[firebase] Error while retrieving FCM token", error);
    // Don't throw, just return null - this is a non-critical feature
    if (error?.code === 'messaging/failed-service-worker-registration') {
      console.warn("[firebase] Service Worker not ready yet, will retry later");
    }
    return null;
  });

  console.log(
    "[firebase] FCM token result:",
    token ? "TOKEN_RECEIVED" : "TOKEN_NULL",
  );
  return { token, reason: "granted" as const, deviceType };
};

export const getStoredFcmToken = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
    if (!raw) return null;

    try {
      const parsed = JSON.parse(raw) as StoredFcmToken;
      if (parsed && typeof parsed.token === "string") {
        return {
          token: parsed.token,
          deviceType: parsed.deviceType || detectDeviceType(),
          updatedAt: parsed.updatedAt,
        };
      }
    } catch {
      /* not JSON; fall through */
    }

    return {
      token: raw,
      deviceType: detectDeviceType(),
    };
  } catch {
    return null;
  }
};

export const setStoredFcmToken = (
  token: string,
  deviceType: DeviceType = detectDeviceType(),
) => {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredFcmToken = {
      token,
      deviceType,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(
      FCM_TOKEN_STORAGE_KEY,
      JSON.stringify(payload),
    );
    console.log(
      "[firebase] Token stored to localStorage under key:",
      FCM_TOKEN_STORAGE_KEY,
    );
    // Verify storage
    const stored = window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
    console.log(
      "[firebase] Verification: stored token =",
      stored ? "PRESENT" : "MISSING",
      "| device:",
      deviceType,
    );
  } catch (err) {
    console.error("[firebase] Failed to store token to localStorage", err);
  }
};

export const getOrRequestFcmToken = async () => {
  const stored = getStoredFcmToken();
  if (stored) {
    console.log(
      "[firebase] getOrRequestFcmToken: stored token = PRESENT",
      "| device:",
      stored.deviceType,
    );
    const { token, deviceType, updatedAt } = stored;
    return { token, deviceType, updatedAt, reason: "stored" as const };
  }

  console.log("[firebase] getOrRequestFcmToken: stored token = MISSING");
  const { token, reason, deviceType } = await requestFcmToken();
  if (token) {
    setStoredFcmToken(token, deviceType);
  }
  return { token, reason, deviceType };
};

/**
 * Non-throwing, time-bounded variant of getOrRequestFcmToken.
 *
 * Notification permission prompts and service-worker setup can stall for an
 * unlimited time, so anything awaited on a critical path (like OTP
 * verification) must not wait on them forever. Falls back to the stored token
 * when the live request times out or fails; the abandoned request keeps
 * running in the background and still stores its token for the next login.
 */
export const getOrRequestFcmTokenSafe = async (
  timeoutMs = 3000,
): Promise<{ token: string | null; reason: string }> => {
  try {
    const result = await withTimeout(getOrRequestFcmToken(), timeoutMs);
    return { token: result.token ?? null, reason: String(result.reason) };
  } catch (error) {
    console.warn("[firebase] getOrRequestFcmTokenSafe gave up:", error);
    return {
      token: getStoredFcmToken()?.token ?? null,
      reason: "timeout_or_error",
    };
  }
};

export const subscribeToForegroundMessages = (
  handler: (payload: MessagePayload) => void,
) => {
  if (typeof window === "undefined") return () => {};

  let cancelled = false;
  let unsubscribe: (() => void) | null = null;

  ensureMessaging()
    .then((setup) => {
      if (!setup || cancelled) return;
      console.log("[firebase] Foreground message listener attached");
      unsubscribe = onMessage(setup.messaging, handler);
    })
    .catch((error) => {
      console.error("[firebase] Failed to attach foreground listener", error);
    });

  return () => {
    cancelled = true;
    if (unsubscribe) unsubscribe();
  };
};
