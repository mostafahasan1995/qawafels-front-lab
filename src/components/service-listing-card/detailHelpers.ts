import { toMoneyNumber } from "@/lib/moneyParse";

export type ServiceDetailPackage = { name: string; price: string };

/** Safe display for optional API values in service detail modals. */
export function displayServiceField(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "string") {
    const t = value.trim();
    return t || "—";
  }
  if (typeof value === "object" && value !== null && "name" in value) {
    const n = String((value as { name?: unknown }).name ?? "").trim();
    return n || "—";
  }
  const s = String(value).trim();
  return s || "—";
}

/**
 * Normalize common API package/add-on shapes into display rows.
 */
export function normalizePackagesFromApi(
  raw: unknown,
  locale: string,
  currencySuffix: string,
): ServiceDetailPackage[] | null {
  if (!raw || !Array.isArray(raw)) return null;
  const out: ServiceDetailPackage[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const name = String(
      o.name ?? o.title ?? o.package_name ?? o.label ?? "",
    ).trim();
    if (!name) continue;
    const priceRaw = o.price ?? o.amount ?? o.total ?? o.formatted_price;
    let priceStr = "";
    if (priceRaw != null && String(priceRaw).trim() !== "") {
      const n = toMoneyNumber(priceRaw, NaN);
      priceStr = Number.isFinite(n)
        ? `${n.toLocaleString(locale)}${currencySuffix}`
        : String(priceRaw).trim();
    }
    out.push({ name, price: priceStr || "—" });
  }
  return out.length ? out : null;
}
