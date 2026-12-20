import { cookies } from "next/headers";
import type UserSession from "@/models/user-session";
import { endpoints } from "@/actions/api-endpoints";
import {
  mergeRefreshedSession,
  type RefreshedAuthData,
} from "@/lib/auth-refresh";

const BASE_URL =
  (process.env.NEXT_PUBLIC_BASE_URL as string | undefined) ||
  (process.env.NEXT_PUBLIC_API_URL as string | undefined) ||
  "https://api-staging.qawafels.com/api";

function buildUrl(base: string, path: string) {
  const left = base.endsWith("/") ? base.slice(0, -1) : base;
  const right = path.startsWith("/") ? path : `/${path}`;
  return `${left}${right}`;
}

async function readJson(response: Response): Promise<any> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function saveSession(session: UserSession): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.set({
      name: "session",
      value: JSON.stringify(session),
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  } catch {
    // Server Components cannot write cookies during render. The refreshed
    // token is still used for the current request; the next action can persist it.
  }
}

async function clearSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("session");
  } catch {
    // Same as saveSession: cookie writes are only available in actions/routes.
  }
}

export type RefreshUserSessionResult =
  | {
      status: "ok";
      accessToken: string;
      session: UserSession | null;
      user: unknown;
    }
  | { status: "logout"; payload: unknown }
  | { status: "error"; statusCode?: number; payload: unknown };

export async function refreshUserSession(
  currentToken: string,
  currentSession: UserSession | null,
  lang = "en",
): Promise<RefreshUserSessionResult> {
  try {
    const response = await fetch(
      buildUrl(BASE_URL, endpoints.auth.refresh),
      {
        method: "POST",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          "Accept-Language": lang,
          lang,
          Authorization: `Bearer ${currentToken}`,
        },
      },
    );
    const payload = await readJson(response);
    const data = payload?.data as RefreshedAuthData | undefined;

    if (
      response.ok &&
      typeof data?.access_token === "string" &&
      data.access_token
    ) {
      const session = mergeRefreshedSession(currentSession, data);
      if (session) await saveSession(session);

      return {
        status: "ok",
        accessToken: data.access_token,
        session,
        user: data.user,
      };
    }

    if (response.status === 401) {
      await clearSession();
      return { status: "logout", payload };
    }

    return { status: "error", statusCode: response.status, payload };
  } catch (error) {
    return { status: "error", payload: error };
  }
}
