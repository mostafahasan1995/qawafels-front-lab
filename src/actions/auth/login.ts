"use server";

import { MutationResponse } from "@/models/global";
import { endpoints } from "../api-endpoints";
import { fetcher } from "@/utlis/fetcher";
import handleSuccessfulLogin from "@/utlis/handle-successful-login";
import { isArchivedAccountLoginError } from "@/lib/archived-account-detect";
import { isTimeoutError } from "@/utlis/withTimeout";
import { getLocale } from "next-intl/server";

// Auth calls answer in well under this; the bound only exists so a stalled
// backend can never leave the login UI spinning forever.
const AUTH_REQUEST_TIMEOUT_MS = 20_000;

const authSignal = () =>
  typeof AbortSignal !== "undefined" &&
  typeof (AbortSignal as any).timeout === "function"
    ? AbortSignal.timeout(AUTH_REQUEST_TIMEOUT_MS)
    : undefined;

async function localizedTimeoutMessage(ar: string, en: string) {
  try {
    const locale = (await getLocale()).toLowerCase();
    return locale.startsWith("ar") ? ar : en;
  } catch {
    return ar;
  }
}

export async function phonelogin(formData: FormData) {
  try {
    return await fetcher<MutationResponse>(formData.has("email") ? "/user/auth/email-login" : endpoints.auth.phonelogin, {
      method: "POST",
      body: formData,
      signal: authSignal(),
    });
  } catch (err: unknown) {
    const any = err as {
      info?: { message?: unknown; errors?: unknown };
      message?: string;
    };
    const raw =
      any?.info?.message ||
      any?.info?.errors ||
      any?.message ||
      "حدث خطأ أثناء إرسال الرمز";
    const msg = typeof raw === "string" ? raw : "حدث خطأ أثناء إرسال الرمز";

    if (isTimeoutError(err)) {
      return {
        success: false,
        message: await localizedTimeoutMessage(
          "انتهت مهلة إرسال الرمز، حاول مرة أخرى",
          "Sending the code timed out, please try again",
        ),
        data: null,
      };
    }

    if (isArchivedAccountLoginError(err)) {
      return {
        success: false,
        message: msg,
        data: { is_archived: true } as MutationResponse["data"],
      };
    }

    return {
      success: false,
      message: msg,
      data: null,
    };
  }
}

export async function phoneloginOtp(formData: FormData) {
  try {
    const data = await fetcher<MutationResponse>(formData.has("email") ? "/user/auth/email-check-code" : endpoints.auth.otp, {
      method: "POST",
      body: formData,
      signal: authSignal(),
    });
    return data;
  } catch (err: unknown) {
    const any = err as {
      info?: { message?: unknown; errors?: unknown };
      message?: string;
    };
    const backendMessage =
      any?.info?.message ||
      any?.info?.errors ||
      any?.message ||
      "حدث خطأ في التحقق من الرمز";
    const msg =
      typeof backendMessage === "string"
        ? backendMessage
        : "حدث خطأ في التحقق من الرمز";

    if (isTimeoutError(err)) {
      return {
        success: false,
        message: await localizedTimeoutMessage(
          "انتهت مهلة التحقق من الرمز، حاول مرة أخرى",
          "Verifying the code timed out, please try again",
        ),
        data: null,
      } as MutationResponse;
    }

    if (isArchivedAccountLoginError(err)) {
      return {
        success: false,
        message: msg,
        data: { is_archived: true } as MutationResponse["data"],
      };
    }

    return {
      success: false,
      message: msg,
      data: null,
    } as MutationResponse;
  }
}

export async function completeProfile(
  formDataOrPayload: FormData | Record<string, unknown>,
  token?: string | null
) {
  const headers: HeadersInit = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const isJson =
    typeof formDataOrPayload === "object" &&
    !(formDataOrPayload instanceof FormData);
  if (isJson) {
    (headers as Record<string, string>)["Content-Type"] = "application/json";
  }

  const body = isJson
    ? JSON.stringify(formDataOrPayload)
    : (formDataOrPayload as FormData);

  try {
    const data = await fetcher<MutationResponse>(
      endpoints.auth.completeProfile,
      {
        method: "POST",
        body,
        headers,
      }
    );

    return data;
  } catch (err: any) {
    const backendMessage =
      err?.info?.message ||
      err?.info?.error ||
      err?.message ||
      "حدث خطأ في حفظ البروفايل";

    return {
      success: false,
      message: backendMessage,
      data: null,
    } as MutationResponse;
  }
}
