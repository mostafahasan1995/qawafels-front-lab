/**
 * Laravel camel detail resources may return `camel.animal_age` as a string,
 * number, or an object with a localized `name` (or `label`).
 */
export function formatCamelAnimalAgeForDisplay(
  animalAge: unknown,
): string | null {
  if (animalAge == null || animalAge === "") return null;
  if (typeof animalAge === "string" || typeof animalAge === "number") {
    const s = String(animalAge).trim();
    return s || null;
  }
  if (typeof animalAge === "object" && animalAge !== null) {
    const o = animalAge as Record<string, unknown>;
    if (typeof o.name === "string" && o.name.trim()) return o.name.trim();
    if (typeof o.label === "string" && o.label.trim()) return o.label.trim();
  }
  return null;
}

export function applyCamelAgesReferenceParam(
  params: URLSearchParams,
  animalType: "camel",
) {
  // Laravel expects boolean-style flags like other reference params (`countries=1`, `colors=1`).
  if (animalType === "camel") params.set("ages", "1");
}
