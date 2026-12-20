/**
 * Pure helpers (safe for server actions + client). Laravel may use 403+is_archived
 * or 422 with Arabic "مؤرشف" on login.
 */

export function isArchivedAccountApiPayload(
  data: unknown,
  status: number,
): boolean {
  if (status !== 403) return false;
  if (!data || typeof data !== "object") return false;
  return (data as { is_archived?: boolean }).is_archived === true;
}

/**
 * Fetcher/server-action shape: `{ status, info: responseBody }`
 * Axios error shape: map to `{ status: response.status, info: response.data }`
 */
export function isArchivedAccountLoginError(err: unknown): boolean {
  const e = err as {
    status?: number;
    info?: unknown;
    message?: string;
  };
  const status = e?.status;
  if (status === 403) {
    return isArchivedAccountApiPayload(e.info, 403);
  }
  if (status !== 422) return false;
  const info = e.info;
  if (info && typeof info === "object") {
    if ((info as { is_archived?: boolean }).is_archived === true) return true;
    const m = (info as { message?: unknown }).message;
    if (typeof m === "string" && /مؤرشف|archived/i.test(m)) return true;
  }
  if (typeof e.message === "string" && /مؤرشف|archived/i.test(e.message)) {
    return true;
  }
  return false;
}
