"use client";

import { useState, useEffect } from "react";

/**
 * Returns true if running on an Apple device (iOS or macOS).
 * Safe to call only on the client side — returns false on the server.
 */
function isAppleDevice(): boolean {
  if (typeof navigator === "undefined") return false;

  const ua = navigator.userAgent.toLowerCase();
  const platform = (navigator.platform ?? "").toLowerCase();

  // iOS: iPhone, iPad, iPod
  const isIOS = /iphone|ipad|ipod/.test(ua);

  // iPadOS 13+ reports itself as "macintel" with touch support
  const isIPadOS =
    platform === "macintel" && (navigator as any).maxTouchPoints > 1;

  // macOS: any Mac desktop/laptop
  const isMacOS = /mac/.test(platform) || /macintosh/.test(ua);

  return isIOS || isIPadOS || isMacOS;
}

/**
 * Returns true if Apple Pay should be shown.
 * - When NEXT_PUBLIC_APPLE_PAY_SHOW_ON_ALL_DEVICES=true  → always true (all devices)
 * - Otherwise → true only on Apple devices (iOS / macOS)
 *
 * This function is client-side only. On the server it always returns false.
 */
export function shouldShowApplePay(): boolean {
  if (typeof window === "undefined") return false;

  const envFlag =
    process.env.NEXT_PUBLIC_APPLE_PAY_SHOW_ON_ALL_DEVICES === "true";

  if (envFlag) return true;

  return isAppleDevice();
}

/**
 * React hook that returns whether Apple Pay should be visible.
 * Initialises to false on the server (and on the first client render) to
 * prevent SSR/hydration mismatches, then updates after mount.
 *
 * Usage:
 *   const applePayVisible = useApplePayVisible();
 */
export function useApplePayVisible(): boolean {
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    setVisible(shouldShowApplePay());
  }, []);

  return visible;
}
