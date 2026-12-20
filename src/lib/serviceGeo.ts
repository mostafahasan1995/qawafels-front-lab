export type ServiceMapCoords = { lat: number; lng: number };

/**
 * Parse list-item `lat` / `lng` for Google Maps. Rejects non-finite
 * numbers and out-of-range coordinates.
 */
export function parseServiceLatLng(
  lat: unknown,
  lng: unknown,
): ServiceMapCoords | null {
  const la = typeof lat === "string" ? parseFloat(lat.trim()) : Number(lat);
  const ln = typeof lng === "string" ? parseFloat(lng.trim()) : Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null;
  return { lat: la, lng: ln };
}

export function googleMapsEmbedUrl(lat: number, lng: number): string {
  const q = `${lat},${lng}`;
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;
}

export function googleMapsLinkUrl(lat: number, lng: number): string {
  const q = `${lat},${lng}`;
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}`;
}
