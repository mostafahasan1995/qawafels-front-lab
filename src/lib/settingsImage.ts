/**
 * Logos come from the dashboard's general settings, where a saved image is
 * written as `[{ collection_name: "logo", url }]` but read back as `{ url }`,
 * a bare URL, or a JSON string of any of those. Every consumer normalizes
 * through here so a logo keeps rendering whichever shape the API returns.
 */

import { normalizeMediaUrl } from "@/lib/serviceMedia";

/** Dashboard setting key -> where that logo is used. Keys are historical:
 *  `colored_logo` is the dashboard logo and `white_logo` the app logo. */
export const LOGO_KEYS = {
  /** Website header (homepage top corner). */
  main: "main_logo",
  /** Admin dashboard sidebar/header. */
  dashboard: "colored_logo",
  /** Website home page, beside the "Qawafel app" block. The footer logo is NOT
   *  this one - it comes from the Footers endpoint (`ataya_logo`). */
  app: "white_logo",
  /** Reserved — not rendered anywhere yet. */
  inverted: "inverted_logo",
} as const;

/**
 * Uploaded media sits under these Laravel paths. Any other root-relative value
 * is a local public asset — notably the `/logo.png` in DEFAULT_GENERAL_SETTINGS
 * — and must not be rewritten onto the API host.
 */
const SERVER_MEDIA_PREFIXES = ["/storage/", "/media/", "/uploads/", "/files/"];

function toDisplayUrl(url: string): string {
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  const path = url.startsWith("/") ? url : `/${url}`;
  return SERVER_MEDIA_PREFIXES.some((prefix) => path.startsWith(prefix))
    ? normalizeMediaUrl(path) ?? path
    : path;
}

function pickUrl(candidate: unknown): string | undefined {
  if (!candidate || typeof candidate !== "object") return undefined;
  const o = candidate as Record<string, unknown>;
  for (const key of ["url", "full_url", "original_url", "file_url"]) {
    const v = o[key];
    if (typeof v === "string" && v.trim()) return v.trim();
    // Some payloads nest one level deeper: { url: { url } }
    if (v && typeof v === "object") {
      const nested = (v as Record<string, unknown>).url;
      if (typeof nested === "string" && nested.trim()) return nested.trim();
    }
  }
  return undefined;
}

/**
 * Resolve a general-settings image value to a URL usable in `src`.
 * Returns `undefined` when the setting is empty or unrecognized, so callers
 * can fall back to their bundled asset.
 */
export function resolveSettingImageUrl(raw: unknown): string | undefined {
  let candidate: unknown = raw;

  if (typeof candidate === "string") {
    const trimmed = candidate.trim();
    if (!trimmed) return undefined;
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        candidate = JSON.parse(trimmed);
      } catch {
        return toDisplayUrl(trimmed);
      }
    } else {
      return toDisplayUrl(trimmed);
    }
  }

  if (Array.isArray(candidate)) {
    for (const item of candidate) {
      const url = typeof item === "string" ? item.trim() : pickUrl(item);
      if (url) return toDisplayUrl(url);
    }
    return undefined;
  }

  const url = pickUrl(candidate);
  return url ? toDisplayUrl(url) : undefined;
}

/** Same as `resolveSettingImageUrl` but always returns something renderable. */
export function settingImageUrlOr(raw: unknown, fallback: string): string {
  return resolveSettingImageUrl(raw) ?? fallback;
}
