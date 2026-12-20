import type UserSession from "@/models/user-session";

export const AUTH_SESSION_REFRESHED_EVENT = "qawafel:session-refreshed";
export const AUTH_SESSION_CLEARED_EVENT = "qawafel:session-cleared";

export type AuthAction = "REFRESH_TOKEN" | "LOGIN_REQUIRED";

export type RefreshedAuthData = {
  access_token?: unknown;
  token_type?: unknown;
  expires_in?: unknown;
  user?: unknown;
};

export function readAuthAction(payload: unknown): AuthAction | null {
  if (!payload || typeof payload !== "object") return null;
  const action = (payload as { action?: unknown }).action;
  return action === "REFRESH_TOKEN" || action === "LOGIN_REQUIRED"
    ? action
    : null;
}

export function mergeRefreshedSession(
  current: UserSession | null,
  data: RefreshedAuthData | null | undefined,
): UserSession | null {
  const accessToken = data?.access_token;
  if (!current || typeof accessToken !== "string" || !accessToken) {
    return current;
  }

  const refreshedUser =
    data?.user && typeof data.user === "object"
      ? (data.user as Partial<UserSession>)
      : {};

  return {
    ...current,
    ...refreshedUser,
    access_token: accessToken,
    token_type:
      typeof data?.token_type === "string"
        ? data.token_type
        : current.token_type,
    expires_in:
      typeof data?.expires_in === "number"
        ? data.expires_in
        : current.expires_in,
  };
}
