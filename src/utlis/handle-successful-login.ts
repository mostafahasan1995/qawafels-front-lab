"use server";

import { cookies } from "next/headers";
import { MutationResponseCustom } from "@/models/global";
import UserSession from "@/models/user-session";

/** API may return access_token or token */
function getAccessToken(
  data: MutationResponseCustom<UserSession>["data"] | null | undefined,
  explicitToken?: string,
): string | undefined {
  if (explicitToken) return explicitToken;
  if (!data) return undefined;
  return (data as any).access_token ?? (data as any).token;
}

export default async function handleSuccessfulLogin(
  response: MutationResponseCustom<UserSession>,
  token?: string,
  phone?: string
) {
  const userData = response.data?.user;
  const accessToken = getAccessToken(response.data, token);

  if (!userData || !accessToken) {
    if (!accessToken) {
      console.warn(
        "[handleSuccessfulLogin] No access_token or token in response.data – session not stored",
      );
    }
    return;
  }

  const updatedSessionData = {
    ...userData,
    access_token: accessToken,
    token_type: response.data?.token_type ?? "Bearer",
    expires_in: response.data?.expires_in ?? 0,
    phone: phone ?? userData.phone,
  };

  const cookieStore = await cookies();
  cookieStore.set({
    name: "session",
    value: JSON.stringify(updatedSessionData),
    httpOnly: true,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
}
