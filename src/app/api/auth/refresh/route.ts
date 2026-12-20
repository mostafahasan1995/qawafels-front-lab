import { NextResponse } from "next/server";
import getServerSession from "@/auth/get-server-session";
import { refreshUserSession } from "@/utlis/refresh-user-session";

export async function POST(request: Request) {
  const session = await getServerSession();

  if (!session?.access_token) {
    return NextResponse.json(
      {
        success: false,
        code: "TOKEN_MISSING",
        message: "Authentication token is missing.",
        action: "LOGIN_REQUIRED",
      },
      { status: 401 },
    );
  }

  const acceptLanguage = request.headers.get("accept-language") || "en";
  const lang = acceptLanguage.toLowerCase().startsWith("ar") ? "ar" : "en";
  const result = await refreshUserSession(
    session.access_token,
    session,
    lang,
  );

  if (result.status === "ok") {
    return NextResponse.json({
      success: true,
      message: "Authentication token refreshed successfully.",
      data: {
        user: result.user ?? { id: session.id },
        access_token: result.accessToken,
        token_type: result.session?.token_type ?? session.token_type,
        expires_in: result.session?.expires_in ?? session.expires_in,
      },
    });
  }

  if (result.status === "logout") {
    return NextResponse.json(
      result.payload ?? {
        success: false,
        code: "LOGIN_REQUIRED",
        message: "Authentication is required.",
        action: "LOGIN_REQUIRED",
      },
      { status: 401 },
    );
  }

  return NextResponse.json(
    {
      success: false,
      message: "Could not refresh authentication token.",
    },
    { status: 502 },
  );
}
