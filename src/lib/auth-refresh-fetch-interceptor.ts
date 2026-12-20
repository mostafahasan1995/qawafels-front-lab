"use client";

import { API_BASE_URL } from "@/lib/axios";
import { readAuthAction } from "@/lib/auth-refresh";
import { refreshSessionClient } from "@/lib/auth-refresh-client";
import { handleUnauthorized } from "@/lib/on-unauthorized";

let installed = false;
let nativeFetch: typeof fetch | null = null;

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function isApiRequest(input: RequestInfo | URL): boolean {
  return getRequestUrl(input).startsWith(API_BASE_URL);
}

async function readResponseJson(response: Response): Promise<any> {
  try {
    return await response.clone().json();
  } catch {
    return null;
  }
}

async function fetchWithRefresh(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  canRetry: boolean,
): Promise<Response> {
  const canRefresh = canRetry && isApiRequest(input);
  const retryableInput =
    canRefresh && input instanceof Request ? input.clone() : input;
  const response = await nativeFetch!(input, init);

  if (!canRefresh || response.status !== 401) {
    return response;
  }

  const payload = await readResponseJson(response);
  const action = readAuthAction(payload);

  if (action === "LOGIN_REQUIRED") {
    await handleUnauthorized();
    return response;
  }

  const hasStreamBody =
    typeof ReadableStream !== "undefined" &&
    init?.body instanceof ReadableStream;

  if (action !== "REFRESH_TOKEN" || hasStreamBody) {
    return response;
  }

  const outcome = await refreshSessionClient();

  if (outcome.token) {
    const headers = new Headers(
      init?.headers ??
        (retryableInput instanceof Request
          ? retryableInput.headers
          : undefined),
    );
    headers.set("Authorization", `Bearer ${outcome.token}`);

    return nativeFetch!(retryableInput, {
      ...init,
      headers,
    });
  }

  if (outcome.shouldLogout) {
    await handleUnauthorized();
  }

  return response;
}

/**
 * Installs a single global fetch interceptor for authenticated API calls.
 * It refreshes once, retries the original request once, and logs out only
 * when the backend returns LOGIN_REQUIRED.
 */
export function ensureAuthRefreshFetchInterceptor(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  nativeFetch = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    fetchWithRefresh(input, init, true)) as typeof fetch;
}
