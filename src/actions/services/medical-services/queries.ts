import { fetcher } from "@/utlis/fetcher";
import { endpoints } from "@/actions/api-endpoints";
import type { BaseAPIResponse } from "@/models/global";
import type {
  MedicalService,
  MedicalServicesResponseData,
} from "@/models/medical-service";
import { normalizeSpecialty, normalizeState } from "@/models/medical-service";

function extractServiceList(json: unknown): MedicalService[] {
  if (Array.isArray(json)) {
    return json as MedicalService[];
  }
  if (!json || typeof json !== "object") return [];
  const root = json as Record<string, unknown>;
  const d = root.data;

  if (Array.isArray(d)) {
    return d as MedicalService[];
  }

  if (d && typeof d === "object") {
    const inner = d as Record<string, unknown>;
    if (Array.isArray(inner.data)) {
      return inner.data as MedicalService[];
    }
    if (Array.isArray(inner.medical_services)) {
      return inner.medical_services as MedicalService[];
    }
  }

  if (Array.isArray(root.medical_services)) {
    return root.medical_services as MedicalService[];
  }

  return [];
}

export function normalizeMedicalServicesResponse(
  json: unknown,
): MedicalServicesResponseData {
  const list = extractServiceList(json);
  const statesMap = new Map<string, { id: string; name: string }>();
  const specialtiesMap = new Map<string, { id: string; name: string }>();

  for (const raw of list) {
    const st = normalizeState(raw.state);
    if (st?.id) {
      statesMap.set(st.id, st);
    }
    const sp = normalizeSpecialty(raw.specialty);
    if (sp) {
      specialtiesMap.set(sp.id, sp);
    }
  }

  return {
    medical_services: list,
    states: Array.from(statesMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    ),
    specialties: Array.from(specialtiesMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    ),
  };
}

export async function getMedicalServices(): Promise<MedicalServicesResponseData> {
  const json = await fetcher<
    BaseAPIResponse<unknown> | Record<string, unknown>
  >(endpoints.services.medical, {
    cache: "no-store",
    fallback: { success: false, message: "", data: [] },
  });
  return normalizeMedicalServicesResponse(json);
}
