"use server";

import UserSession from "@/models/user-session";
import { getLocale } from "next-intl/server";
import { readAuthAction } from "@/lib/auth-refresh";
import { refreshUserSession } from "@/utlis/refresh-user-session";

const BASE_URL =
  (process.env.NEXT_PUBLIC_BASE_URL as string | undefined) ||
  (process.env.NEXT_PUBLIC_API_URL as string | undefined) ||
  "https://api-staging.qawafels.com/api";

function buildUrl(base: string, path: string) {
  const p = (path || "").trim();
  if (/^https?:\/\//i.test(p)) return p;
  const b = (base || "").trim();
  if (!b) return p;
  const left = b.endsWith("/") ? b.slice(0, -1) : b;
  const right = p.startsWith("/") ? p : `/${p}`;
  return `${left}${right}`;
}

interface FetcherOptions<T> extends RequestInit {
  headers?: Record<string, string>;
  token?: string;
  next?: { revalidate?: number; tags?: string[] };
  disableAuth?: boolean;
  /** Optional value for read-only UI requests when the API is unavailable. */
  fallback?: T | (() => T);
}

interface FetcherError extends Error {
  info?: any;
  status?: number;
}

export async function fetcher<T>(
  url: string,
  options: FetcherOptions<T> = {},
  isFetching?: boolean,
): Promise<T> {
  const locale = await getLocale();

  const headers: Record<string, string> = {
    ...options.headers,
    lang: locale,
    "Accept-Language": locale,
    Accept: "application/json",
  };
  let session: UserSession | null = null;
  let authToken: string | undefined;

  if (!options.disableAuth) {
    if (options.token) {
      authToken = options.token;
      headers.Authorization = `Bearer ${options.token}`;
    } else {
      try {
        const { cookies } = await import("next/headers");
        const cookieStore = await cookies();
        const sessionCookie = cookieStore.get("session");
        if (sessionCookie?.value) {
          session = JSON.parse(sessionCookie.value) as UserSession;
          if (session?.access_token) {
            authToken = session.access_token;
            headers.Authorization = `Bearer ${session.access_token}`;
          }
        }
      } catch (err) {
        /* console.warn("Unable to parse session cookie:", err); */
      }
    }
  }

  try {
    const method = (options.method || "GET").toUpperCase();
    const {
      token: _token,
      disableAuth: _disableAuth,
      fallback: _fallback,
      ...requestOptions
    } = options;
    const fetchOptions: RequestInit & {
      next?: { revalidate?: number; tags?: string[] };
    } = {
      ...requestOptions,
      headers,
    };

    const wantsNoStore = fetchOptions.cache === "no-store";

    if (method === "GET") {
      if (!wantsNoStore) {
        fetchOptions.next = {
          revalidate: options.next?.revalidate ?? 300,
          ...(options.next?.tags ? { tags: options.next.tags } : {}),
        };
      }
    } else {
      fetchOptions.cache = "no-store";
    }

    let response = await fetch(buildUrl(BASE_URL, url), fetchOptions);

    if (
      response.status === 401 &&
      !options.disableAuth &&
      authToken &&
      !url.includes("/auth/refresh")
    ) {
      let action: ReturnType<typeof readAuthAction> = null;
      try {
        action = readAuthAction(await response.clone().json());
      } catch {
        // Non-JSON 401; keep the original response for the caller.
      }

      if (action === "REFRESH_TOKEN") {
        const refresh = await refreshUserSession(authToken, session, locale);
        if (refresh.status === "ok") {
          headers.Authorization = `Bearer ${refresh.accessToken}`;
          response = await fetch(buildUrl(BASE_URL, url), fetchOptions);
        }
      }
    }

    if (!response.ok) {
      // Avoid noisy logs for expected validation errors (e.g., 422 OTP invalid).
      if (response.status >= 500) {
        console.error(
          `❌ Fetch failed: ${response.status} ${response.statusText}`,
        );
      }

      let errorBody = null;
      try {
        const text = await response.text();
        try {
          errorBody = JSON.parse(text);
        } catch {
          errorBody = text;
        }
      } catch {
        errorBody = null;
      }

      if (response.status >= 500) {
        console.error("🚨 Backend error response:", errorBody);
      }

      const backendMsg =
        (errorBody as any)?.message ||
        (errorBody as any)?.errors ||
        (errorBody as any)?.error ||
        "Request failed";
      const error = new Error(
        typeof backendMsg === "string" ? backendMsg : "Request failed",
      ) as any;
      error.status = response.status;
      error.info = errorBody;
      throw error; // Server action error propagation
    }

    if (response.status === 204) {
      return {} as T;
    }

    const contentType = response.headers.get("content-type") || "";
    const responseText = await response.text();
    const trimmed = responseText.trim();
    const looksJson = trimmed.startsWith("{") || trimmed.startsWith("[");

    if (contentType.includes("application/json") || looksJson) {
      try {
        return JSON.parse(responseText) as T;
      } catch {
        console.error("Invalid JSON response:", {
          url,
          status: response.status,
          contentType,
          snippet: responseText.slice(0, 200),
        });
        return {} as T;
      }
    }

    if (!trimmed) {
      return {} as T;
    }

    console.error("Unexpected response format:", {
      url,
      status: response.status,
      contentType,
      snippet: responseText.slice(0, 200),
    });
    return {} as T;
  } catch (err: any) {
    if (Object.prototype.hasOwnProperty.call(options, "fallback")) {
      return (typeof options.fallback === "function"
        ? (options.fallback as () => T)()
        : options.fallback) as T;
    }

    const status = err?.status;
    if (!status || status >= 500) {
      console.log("Network or fetch error:", err?.message || err);
    }

    const error: FetcherError = new Error(
      err?.message || "Network or server error",
    ) as FetcherError;
    error.status = err?.status ?? undefined;
    error.info = err?.info ?? err;
    throw error;
  }
}
