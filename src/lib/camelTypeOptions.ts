/**
 * Camel `type` values the API accepts for each gender. The backend renamed them
 * (castrated → qaoud, breeding_female → laqha, non_breeding_female → bakrah) and
 * rejects the old values with "camel.type is not in the allowed list".
 * Labels: `ADD_LISTING.STEP4.type_options.<value>` and `AUCTIONS_FILTERS.type.<value>`.
 */
export const CAMEL_TYPES_BY_GENDER = {
  male: ["male", "qaoud"],
  female: ["bakrah", "laqha", "maasher", "dariba", "hayel"],
} as const;

const CAMEL_TYPES: readonly string[] = [
  ...CAMEL_TYPES_BY_GENDER.male,
  ...CAMEL_TYPES_BY_GENDER.female,
];

function camelTypesForGender(
  gender: string | null | undefined,
): readonly string[] {
  if (gender === "male") return CAMEL_TYPES_BY_GENDER.male;
  if (gender === "female") return CAMEL_TYPES_BY_GENDER.female;
  return [];
}

/**
 * Label of a camel type through a translator whose `prefix` block holds one key
 * per type (`"type."` for AUCTIONS_FILTERS, `"type_options."` for ADD_LISTING.STEP4).
 * Unknown values are shown as they came from the API.
 */
export function camelTypeLabel(
  value: unknown,
  t: (key: string) => string,
  prefix: string,
): string {
  const key = String(value ?? "").trim();
  if (!key) return "";
  return CAMEL_TYPES.includes(key) ? t(`${prefix}${key}`) : key;
}

/** Options for a gender, labelled through `ADD_LISTING.STEP4`. */
export function camelTypeOptions(
  gender: string | null | undefined,
  tStep4: (key: string) => string,
): Array<{ value: string; label: string }> {
  return camelTypesForGender(gender).map((value) => ({
    value,
    label: tStep4(`type_options.${value}`),
  }));
}

/** Same options, plus the current value when it is not one of them (legacy data). */
export function camelTypeSelectItems(
  gender: string | null | undefined,
  currentType: string | null | undefined,
  tStep4: (key: string) => string,
): Array<{ value: string; label: string }> {
  const options = camelTypeOptions(gender, tStep4);
  const current = currentType ? String(currentType) : "";
  if (!current || options.some((o) => o.value === current)) return options;
  return [...options, { value: current, label: current }];
}
