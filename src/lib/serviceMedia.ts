/**
 * Shared Laravel `media_files` handling for service listing pages.
 * Medical & products: `media_files.images` (multi). Transport: `media_files.logo` (single).
 */

export const SERVICE_IMAGE_FALLBACK = "/placeholder.jpg";

function getClientSideApiBase(): string {
  if (typeof process === "undefined") {
    return "https://api-staging.qawafels.com/api";
  }
  return (
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://api-staging.qawafels.com/api"
  );
}

/**
 * Resolve media paths for Next/Image: absolute URLs unchanged; root-relative
 * paths joined against `NEXT_PUBLIC_BASE_URL` / `NEXT_PUBLIC_API_URL` (see `src/lib/axios.ts`).
 */
export function normalizeMediaUrl(
  raw: string | null | undefined,
): string | undefined {
  if (raw == null) return undefined;
  const s = String(raw).trim();
  if (!s) return undefined;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return s;
  const base = getClientSideApiBase();
  try {
    const path = s.startsWith("/") ? s : `/${s}`;
    return new URL(path, base).href;
  } catch {
    return s;
  }
}

function isProbablyMediaObject(o: Record<string, unknown>): boolean {
  return (
    typeof o.url === "string" ||
    typeof o.full_url === "string" ||
    typeof o.original_url === "string"
  );
}

/** `images` / `gallery` may be an array, a single media object, or a keyed map. */
function coerceImageItems(raw: unknown): unknown[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (isProbablyMediaObject(o)) return [raw];
    return Object.values(o);
  }
  return [];
}

function pickRawUrlFromItem(item: unknown): string | undefined {
  if (item == null) return undefined;
  if (typeof item === "string") {
    const t = item.trim();
    return t || undefined;
  }
  if (typeof item !== "object") return undefined;
  const o = item as Record<string, unknown>;
  for (const key of ["url", "full_url", "original_url"] as const) {
    const v = o[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

function collectNormalizedUrls(items: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const raw = pickRawUrlFromItem(item);
    if (!raw) continue;
    const norm = normalizeMediaUrl(raw);
    if (!norm) continue;
    if (seen.has(norm)) continue;
    seen.add(norm);
    out.push(norm);
  }
  return out;
}

/**
 * Medical & products: all gallery URLs from `media_files.images`.
 * Supports `images` as array, keyed object, or single media object; `media_files` as a bare array.
 * Uses `gallery` only as a legacy fallback when `images` is missing/empty.
 */
export function extractMultiImagesFromMediaFiles(
  mediaFiles: unknown,
): string[] {
  if (mediaFiles == null) return [];

  if (Array.isArray(mediaFiles)) {
    return collectNormalizedUrls(mediaFiles);
  }

  if (typeof mediaFiles !== "object") return [];

  const mf = mediaFiles as Record<string, unknown>;

  let urls = collectNormalizedUrls(coerceImageItems(mf.images));
  if (!urls.length && mf.gallery != null) {
    urls = collectNormalizedUrls(coerceImageItems(mf.gallery));
  }
  return urls;
}

/** Transport: at most one URL from `media_files.logo` (no gallery). */
export function extractTransportLogoUrls(mediaFiles: unknown): string[] {
  if (
    mediaFiles == null ||
    typeof mediaFiles !== "object" ||
    Array.isArray(mediaFiles)
  ) {
    return [];
  }
  const logo = (mediaFiles as Record<string, unknown>).logo;
  const raw = pickRawUrlFromItem(logo);
  if (!raw) return [];
  const norm = normalizeMediaUrl(raw);
  return norm ? [norm] : [];
}

/** Products: `media_files.images` first; then optional root `image` string if gallery is empty. */
export function extractProductImages(record: Record<string, unknown>): string[] {
  const fromMedia = extractMultiImagesFromMediaFiles(record.media_files);
  if (fromMedia.length) return fromMedia;
  const rootImage = record.image;
  if (typeof rootImage === "string" && rootImage.trim()) {
    const norm = normalizeMediaUrl(rootImage.trim());
    return norm ? [norm] : [];
  }
  return [];
}

export function withServiceImageFallback(
  urls: string[],
  fallback: string = SERVICE_IMAGE_FALLBACK,
): string[] {
  return urls.length > 0 ? urls : [fallback];
}

/** First thumbnail URL for cards (multi-image services). */
export function cardThumbnailsFromGallery(gallery: string[]): string[] {
  if (!gallery.length) return [];
  return [gallery[0]];
}
