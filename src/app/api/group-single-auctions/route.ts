import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import type UserSession from "@/models/user-session";
import { readAuthAction } from "@/lib/auth-refresh";
import { refreshUserSession } from "@/utlis/refresh-user-session";

const API_URL =
  (process.env.NEXT_PUBLIC_BASE_URL as string) ||
  "https://api-staging.qawafels.com/api";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const groupId = searchParams.get("groupId");
  const cursor = searchParams.get("cursor");
  const auctionGroupId = searchParams.get("auction_group_id");

  if (!groupId) {
    return NextResponse.json(
      { success: false, message: "groupId is required" },
      { status: 400 },
    );
  }

  let session: UserSession | null = null;
  let authToken: string | undefined;
  try {
    const sessionCookie = req.cookies.get("session")?.value;
    if (sessionCookie) {
      session = JSON.parse(sessionCookie) as UserSession;
      authToken = session?.access_token;
    }
  } catch {
    // ignore parse errors
  }

  const acceptLang = req.headers.get("accept-language") || "ar";
  const lang = acceptLang.split(",")[0]?.split("-")[0] || "ar";

  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (auctionGroupId) params.set("auction_group_id", auctionGroupId);
  const query = params.toString() ? `?${params.toString()}` : "";

  const loadAuctions = (token?: string) =>
    axios.get(
      `${API_URL}/user/group-auctions/${groupId}/single-auctions${query}`,
      {
        headers: {
          Accept: "application/json",
          "Accept-Language": lang,
          lang,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
    );

  try {
    const response = await loadAuctions(authToken);
    return NextResponse.json(response.data, { status: 200 });
  } catch (error: any) {
    const action = readAuthAction(error?.response?.data);

    if (
      error?.response?.status === 401 &&
      action === "REFRESH_TOKEN" &&
      authToken
    ) {
      const refresh = await refreshUserSession(authToken, session, lang);
      if (refresh.status === "ok") {
        try {
          const retry = await loadAuctions(refresh.accessToken);
          return NextResponse.json(retry.data, { status: 200 });
        } catch (retryError: any) {
          error = retryError;
        }
      }
    }

    const status = error?.response?.status ?? 500;
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Failed to fetch group single auctions";

    return NextResponse.json({ success: false, message }, { status });
  }
}
