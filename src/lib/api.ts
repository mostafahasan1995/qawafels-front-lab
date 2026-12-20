// @/lib/api.ts
import { endpoints } from "@/actions/api-endpoints";
import type {
  NotificationsResponse,
  MarkAsReadRequest,
  DeleteNotificationsRequest,
} from "@/types/api/notifications.types";
import { handleUnauthorized } from "@/lib/on-unauthorized";
import { checkProfileIncompleteResponse } from "@/lib/profile-incomplete";
import { readAuthAction } from "@/lib/auth-refresh";
import { API_BASE_URL } from "@/lib/axios";

export { handleUnauthorized };

const BASE_URL = API_BASE_URL;

/**
 * On 401 from client: clear user data and redirect to home.
 * On 403 + profile_complete: false: open the complete-profile form.
 * No-op on server.
 */
async function checkUnauthorized(res: Response): Promise<void> {
  if (typeof window === "undefined") return;
  if (res.status === 401) {
    try {
      const payload = await res.clone().json();
      if (readAuthAction(payload) === "REFRESH_TOKEN") return;
    } catch {
      // Non-JSON 401; fall through to logout.
    }
    await handleUnauthorized();
    return;
  }
  await checkProfileIncompleteResponse(res);
}
function normalizeLang(lang?: string) {
  const v = (lang || "").toLowerCase().trim();
  if (!v) return undefined;
  if (v === "ar" || v.startsWith("ar")) return "ar";
  if (v === "en" || v.startsWith("en")) return "en";
  return undefined;
}

export type FooterLink = {
  name: string;
  url: string;
};

export type GeneralSettingValue =
  | string
  | number
  | boolean
  | null
  // Simple image object
  | { id: string | number | null; url: string }
  // Social object from footer API: { value: string; image: { id, url } }
  | { value?: string; image?: { id: string | number | null; url: string } };

export type GeneralSettingsMap = Record<string, GeneralSettingValue>;

export type PrivacyPolicyItem = {
  id: string;
  title: string;
  body: string;
};

export async function fetchGeneralSettings(lang: string) {
  const url = `${BASE_URL}/user/general-settings`;

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      lang,
    },
    cache: "no-store",
  });

  await checkUnauthorized(res);
  if (!res.ok) {
    throw new Error(`General settings request failed: ${res.status}`);
  }

  const json = await res.json();
  const root = json.data ?? json;

  // Placeholder files returned by the API for never-uploaded images are not
  // publicly served (403). Drop them so consumers fall back to local defaults.
  const isPlaceholderValue = (value: unknown): boolean =>
    typeof value === "string" && value.includes("/storage/images/default/");

  // API returns either:
  // - { data: { ...settings } }
  // - { data: [ { key, value }, ... ] }
  // - or directly { ...settings }
  const settingsRaw = (root.data ?? root) as unknown;

  // If we get an array of { key, value }, normalize it to a key->value map
  if (Array.isArray(settingsRaw)) {
    const map: Record<string, any> = {};
    for (const item of settingsRaw) {
      if (!item || typeof item !== "object") continue;
      const maybe = item as { key?: unknown; value?: unknown };
      if (typeof maybe.key === "string" && !isPlaceholderValue(maybe.value)) {
        map[maybe.key] = maybe.value as any;
      }
    }
    return map;
  }

  if (!settingsRaw || typeof settingsRaw !== "object") return {};

  const settings = { ...(settingsRaw as Record<string, any>) };
  for (const key of Object.keys(settings)) {
    if (isPlaceholderValue(settings[key])) delete settings[key];
  }
  return settings;
}

export async function fetchFooterSettings(lang: string) {
  // Footer data (including social icons) comes from the dedicated footer endpoint
  const url = `${BASE_URL}/user/footer`;

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      lang,
    },
    cache: "no-store",
  });

  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`Footer settings request failed: ${res.status}`);

  const json = await res.json();
  const root = json.data ?? json;
  const items = (root.data ?? root) as {
    key: string;
    value: GeneralSettingValue;
  }[];

  return items.reduce<GeneralSettingsMap>((acc, item) => {
    // Skip placeholder images (never uploaded) — they 403 on the storage.
    if (
      typeof item?.value === "string" &&
      item.value.includes("/storage/images/default/")
    ) {
      return acc;
    }
    acc[item.key] = item.value;
    return acc;
  }, {});
}

export async function fetchFooterLinks(lang: string): Promise<FooterLink[]> {
  const url = `${BASE_URL}/user/links`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      lang,
    },
    cache: "no-store",
  });
  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`Footer links request failed: ${res.status}`);

  const json = await res.json();

  const root = json.data ?? json;
  const items = (root.data ?? root) as unknown;
  if (!Array.isArray(items)) return [];

  return items
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const maybe = item as { name?: unknown; url?: unknown };
      if (typeof maybe.name !== "string" || typeof maybe.url !== "string") {
        return null;
      }
      return { name: maybe.name, url: maybe.url } as FooterLink;
    })
    .filter((x): x is FooterLink => Boolean(x));
}

export async function fetchPrivacyPolicy(
  lang: string,
): Promise<PrivacyPolicyItem[]> {
  const url = `${BASE_URL}/user/privacy-policy`;

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      lang,
    },
    cache: "no-store",
  });

  await checkUnauthorized(res);
  if (!res.ok) {
    throw new Error(`Privacy policy request failed: ${res.status}`);
  }

  const json = await res.json();
  const root = json.data ?? json;
  const items = (root.data ?? root) as unknown;

  if (!Array.isArray(items)) return [];

  return items
    .map((item, index) => {
      if (!item || typeof item !== "object") return null;
      const anyItem = item as {
        id?: unknown;
        title?: unknown;
        body?: unknown;
      };

      const id =
        typeof anyItem.id === "string" || typeof anyItem.id === "number"
          ? String(anyItem.id)
          : `section-${index}`;

      const title =
        typeof anyItem.title === "string" ? anyItem.title.trim() : "";
      const body =
        typeof anyItem.body === "string" ? anyItem.body.trim() : "";

      if (!title && !body) return null;

      return { id, title, body } satisfies PrivacyPolicyItem;
    })
    .filter((x): x is PrivacyPolicyItem => Boolean(x));
}

export async function fetchAuctionConfig(
  animalType: "camel" = "camel",
) {
  const params = new URLSearchParams({
    countries: "1",
    additional_services: "1",
    animal_type: animalType,
  });
  const res = await fetch(
    `/user/config/auction-reference-data?${params.toString()}`,
    {
      credentials: "include",
    },
  );
  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`Config request failed: ${res.status}`);
  const json = await res.json();
  return json.data ?? json;
}

export async function fetchCountries() {
  const params = new URLSearchParams({
    countries: "1",
  });

  const res = await fetch(
    `${BASE_URL}/user/config/reference-data?${params.toString()}`,
    /* {
      credentials: "include",
    } */
  );

  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`Countries request failed: ${res.status}`);
  const json = await res.json();
  const data = json.data ?? json;
  return data.countries ?? [];
}

export async function fetchFaqCategories(lang: string) {
  const url = `${BASE_URL}${endpoints.faq.categories}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      lang,
    },
    next: { revalidate: 60 },
  });
  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`FAQ categories request failed: ${res.status}`);
  const json = await res.json();
  return (json.data ?? json) as { id: string; name: string }[];
}

export async function fetchFaqs(params: {
  faq_category_id?: string;
  search?: string;
  lang: string;
}) {
  const searchParams = new URLSearchParams();
  if (params.faq_category_id) {
    searchParams.set("faq_category_id", params.faq_category_id);
  }
  if (params.search) {
    searchParams.set("search", params.search);
  }

  const qs = searchParams.toString();
  const url = `${BASE_URL}${endpoints.faq.index}${qs ? `?${qs}` : ""}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      lang: params.lang,
    },
    next: { revalidate: 60 },
  });
  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`FAQ request failed: ${res.status}`);
  const json = await res.json();
  return (json.data ?? json) as {
    id: string;
    faq_category_id: string;
    title: string;
    body: string;
  }[];
}

export async function fetchTerms(lang: string) {
  const url = `${BASE_URL}${endpoints.legal.terms}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      lang,
    },
    next: { revalidate: 300 },
  });
  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`Terms request failed: ${res.status}`);
  const json = await res.json();
  const root = json.data ?? json;
  const items = (root.data ?? root) as {
    id: string;
    title: string;
    body: string;
  }[];
  return items;
}

export async function fetchNotifications(
  perPage: number = 100,
  token?: string | null,
  lang?: string,
): Promise<NotificationsResponse> {
  const normalizedLang = normalizeLang(lang);
  const url = `${BASE_URL}${endpoints.notifications.index}?per_page=${perPage}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      ...(normalizedLang
        ? {
            lang: normalizedLang,
          }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`Notifications request failed: ${res.status}`);
  return res.json();
}

export async function markNotificationsAsRead(
  notificationIds: string[],
  token?: string | null,
  lang?: string,
): Promise<void> {
  const normalizedLang = normalizeLang(lang);
  const url = `${BASE_URL}${endpoints.notifications.markAsRead}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(normalizedLang
        ? {
            lang: normalizedLang,
            Lang: normalizedLang,
            "Accept-Language": normalizedLang,
          }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      notification_ids: notificationIds,
    } as MarkAsReadRequest),
  });

  await checkUnauthorized(res);
  if (!res.ok) throw new Error(`Mark as read request failed: ${res.status}`);
}

export async function deleteNotifications(
  notificationIds: string[],
  token?: string | null,
  lang?: string,
): Promise<void> {
  const normalizedLang = normalizeLang(lang);
  const url = `${BASE_URL}${endpoints.notifications.delete}`;
  const res = await fetch(url, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(normalizedLang
        ? {
            lang: normalizedLang,
            Lang: normalizedLang,
            "Accept-Language": normalizedLang,
          }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      notification_ids: notificationIds,
    } as DeleteNotificationsRequest),
  });

  await checkUnauthorized(res);
  if (!res.ok)
    throw new Error(`Delete notifications request failed: ${res.status}`);
}
