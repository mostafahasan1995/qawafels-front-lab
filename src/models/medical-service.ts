import { extractMultiImagesFromMediaFiles, normalizeMediaUrl } from "@/lib/serviceMedia";

export interface State {
  id: string;
  name: string;
}

/** Filter chip option derived from API or "all" */
export interface SpecialtyOption {
  id: string;
  name: string;
}

export interface MediaFile {
  id?: string | number | null;
  url?: string | null;
  full_url?: string | null;
  original_url?: string | null;
}

/**
 * Laravel MedicalServiceResource + typical Spatie shapes.
 * `specialty` is a string on the resource; `media_files` may be an object or collection array.
 */
export interface MedicalService {
  id: string;
  doctor_name: string;
  whatsapp_number: string;
  phone_number: string;
  description: string;
  state: State | null;
  /** Raw API value: string specialty name, or legacy nested object */
  specialty: string | SpecialtyOption | null;
  animal_type?: string | null;
  lat?: string | number | null;
  lng?: string | number | null;
  /** Aggregate rating (string from API). */
  rating?: string | null;
  /** List rows include packages when eager-loaded. */
  packages?: unknown;
  media_files: unknown;
}

export interface MedicalServicesResponseData {
  states: State[];
  specialties: SpecialtyOption[];
  medical_services: MedicalService[];
}

/** First gallery URL from `media_files` (`images`, multi-image contract). */
export function resolveMedicalMediaUrl(media: unknown): string | undefined {
  const all = resolveMedicalMediaUrls(media);
  return all[0];
}

/** All distinct image URLs from `media_files` for card (first) + modal gallery. */
export function resolveMedicalMediaUrls(media: unknown): string[] {
  if (typeof media === "string") {
    const n = normalizeMediaUrl(media.trim());
    return n ? [n] : [];
  }
  return extractMultiImagesFromMediaFiles(media);
}

export function normalizeSpecialty(
  raw: MedicalService["specialty"],
): SpecialtyOption | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    const name = raw.trim();
    if (!name) return null;
    return { id: name, name };
  }
  if (typeof raw === "object" && raw.id != null) {
    return {
      id: String(raw.id),
      name: String(raw.name ?? raw.id),
    };
  }
  return null;
}

export function normalizeState(raw: unknown): State | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const id = o.id;
  if (id == null || String(id).trim() === "") return null;
  return {
    id: String(id),
    name: String(o.name ?? ""),
  };
}
