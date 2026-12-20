"use client";

import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import { API_BASE_URL, api } from "@/lib/axios";
import { readAuthAction } from "@/lib/auth-refresh";
import { refreshSessionClient } from "@/lib/auth-refresh-client";
import { handleUnauthorized } from "@/lib/on-unauthorized";

type RetryableConfig = InternalAxiosRequestConfig & {
  _authRetried?: boolean;
};

function isApiRequest(config: InternalAxiosRequestConfig): boolean {
  const url = config.url ?? "";
  if (url.startsWith(API_BASE_URL)) return true;
  return `${config.baseURL ?? ""}${url}`.startsWith(API_BASE_URL);
}

function attachAuthRefreshInterceptor(instance: AxiosInstance): void {
  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const response = error.response;
      const config = error.config as RetryableConfig | undefined;

      if (
        !response ||
        response.status !== 401 ||
        !config ||
        !isApiRequest(config)
      ) {
        throw error;
      }

      const action = readAuthAction(response.data);

      if (action === "LOGIN_REQUIRED") {
        await handleUnauthorized();
        throw error;
      }

      if (action !== "REFRESH_TOKEN" || config._authRetried) {
        throw error;
      }

      config._authRetried = true;
      const outcome = await refreshSessionClient();

      if (outcome.token) {
        config.headers = config.headers ?? {};
        (config.headers as Record<string, unknown>).Authorization =
          `Bearer ${outcome.token}`;
        return instance.request(config);
      }

      if (outcome.shouldLogout) {
        await handleUnauthorized();
      }

      throw error;
    },
  );
}

let installed = false;

/** Covers every axios call (default instance + `api`). Idempotent, client only. */
export function ensureAuthRefreshAxiosInterceptors(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  attachAuthRefreshInterceptor(axios);
  attachAuthRefreshInterceptor(api);
}
