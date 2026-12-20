/**
 * Shared helpers for animal vaccination status (replaces legacy `is_pregnant` during API rollout).
 */

export type VaccinationStatusValue = "vaccinated" | "unvaccinated" | "unsure";

const CANONICAL: ReadonlySet<string> = new Set([
  "vaccinated",
  "unvaccinated",
  "unsure",
]);

function normalizeString(raw: string): VaccinationStatusValue {
  const s = raw.trim().toLowerCase();
  if (s === "unknown") return "unsure";
  if (CANONICAL.has(s)) return s as VaccinationStatusValue;
  return "unsure";
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function resolveFromRecord(animal: Record<string, unknown>): VaccinationStatusValue | null {
  const hasVsKey = "vaccination_status" in animal;
  const hasIpKey = "is_pregnant" in animal;
  const vs = animal.vaccination_status;
  const ip = animal.is_pregnant;

  if (typeof vs === "string" && vs.trim() !== "") {
    return normalizeString(vs);
  }
  if (hasVsKey && (vs === null || vs === "")) {
    return "unsure";
  }

  if (typeof ip === "boolean") {
    return ip ? "vaccinated" : "unvaccinated";
  }
  if (hasIpKey && (ip === null || ip === undefined)) {
    return "unsure";
  }

  return null;
}

/**
 * Normalize from `vaccination_status`, legacy `is_pregnant`, temporary `"unknown"`, or null/undefined.
 * - `true` → vaccinated
 * - `false` → unvaccinated
 * - `null` / `undefined` when `is_pregnant` key exists → unsure
 * - `"unknown"` → unsure
 */
export function normalizeVaccinationStatusFromPayload(
  input: { vaccination_status?: unknown; is_pregnant?: unknown } | null | undefined,
): VaccinationStatusValue | null {
  if (!input) return null;
  if (!isRecord(input)) return null;
  return resolveFromRecord(input);
}

/** Read camel (or nested animal) and return normalized status, or null if the API sent no signal. */
export function extractVaccinationStatusFromAnimal(
  animal: unknown,
): VaccinationStatusValue | null {
  if (!isRecord(animal)) return null;
  return resolveFromRecord(animal);
}

/**
 * Whether the UI should show a vaccination row without using `typeof x === "boolean"`.
 * True when either field is present on the object, or the animal is a breeding female (field applies).
 */
export function shouldDisplayVaccinationStatusRow(
  animal: unknown,
  opts?: { breedingFemaleType?: string },
): boolean {
  if (!isRecord(animal)) return false;

  const type = String(animal.type ?? "").trim();
  const breedingKey = opts?.breedingFemaleType ?? "laqha";
  if (type === breedingKey) return true;

  if ("vaccination_status" in animal) return true;
  if ("is_pregnant" in animal) return true;

  return false;
}

/**
 * Resolved status for display: when the row should show but the API omitted values, default to `unsure`.
 */
export function getVaccinationStatusForDisplay(
  animal: unknown,
  opts?: { breedingFemaleType?: string },
): VaccinationStatusValue | null {
  if (!shouldDisplayVaccinationStatusRow(animal, opts)) return null;
  const fromPayload = extractVaccinationStatusFromAnimal(animal);
  if (fromPayload !== null) return fromPayload;

  const type = isRecord(animal)
    ? String(animal.type ?? "").trim()
    : "";
  const breedingKey = opts?.breedingFemaleType ?? "laqha";
  if (type === breedingKey) return "unsure";

  return null;
}

/**
 * Localized value label. Use with `useTranslations("ANIMAL_VACCINATION_STATUS")`
 * so keys `vaccinated` | `unvaccinated` | `unsure` resolve.
 */
export function vaccinationStatusValueLabel(
  status: VaccinationStatusValue,
  t: (key: string) => string,
): string {
  return t(status);
}

/**
 * Migrate persisted listing form: legacy `isPregnant` boolean → `vaccination_status`.
 */
export function vaccinationStatusFromLegacyFormFields(input: {
  vaccination_status?: unknown;
  isPregnant?: unknown;
}): VaccinationStatusValue | undefined {
  const vs = input.vaccination_status;
  if (typeof vs === "string" && vs.trim() !== "") {
    return normalizeString(vs);
  }
  const ip = input.isPregnant;
  if (ip === true) return "vaccinated";
  if (ip === false) return "unvaccinated";
  return undefined;
}
