"use server";

import { cookies } from "next/headers";
import { endpoints } from "../api-endpoints";
import { fetcher } from "@/utlis/fetcher";

/** Clears only the session cookie (no API call). Use from client on 401 to clear and redirect. */
export async function clearSessionOnly(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}

export async function logout(): Promise<boolean> {
  const clearSession = clearSessionOnly;

  try {
    const result = await fetcher<{ success?: boolean; message?: string }>(
      endpoints.auth.logout,
      { method: "POST" },
    );
    const ok =
      result?.success === true ||
      (result?.success !== false && result !== null && result !== undefined);
    if (ok) {
      await clearSession();
      return true;
    }
    // API said fail – still clear local session so user is logged out in UI
    await clearSession();
    return true;
  } catch (err: any) {
    // 401 Unauthenticated = token expired/invalid; still clear cookie and treat as success
    const is401 = err?.status === 401;
    if (is401) {
      await clearSession();
      return true;
    }
    console.error("❌ Logout request error:", err?.message ?? err, err?.status);
    await clearSession();
    return true;
  }
}
