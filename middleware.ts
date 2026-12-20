import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { localePrefix } from "@/config/locales";
import locales from "@/config/locales";

const SESSION_COOKIE = "session";

/** Match /dashboard, /dashboard/..., /ar/dashboard, /en/dashboard, etc. */
function pathHasSegment(pathname: string, segment: string): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === segment) return true;
  if (
    parts.length >= 2 &&
    (parts[0] === "ar" || parts[0] === "en") &&
    parts[1] === segment
  ) {
    return true;
  }
  return false;
}

function isDashboardPath(pathname: string): boolean {
  return pathHasSegment(pathname, "dashboard");
}

const otherUserOnlySegments = ["cart", "profile"] as const;

function isOtherUserOnlyPath(pathname: string): boolean {
  return otherUserOnlySegments.some((seg) => pathHasSegment(pathname, seg));
}

function resolveLocaleForRedirect(request: NextRequest, pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "ar" || parts[0] === "en") return parts[0];
  const fromCookie = request.cookies.get("NEXT_LOCALE")?.value;
  if (fromCookie === "ar" || fromCookie === "en") return fromCookie;
  return "ar";
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Important: Never run locale/auth middleware on API routes
  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  const hasLangCookie = request.cookies.get("NEXT_LOCALE")?.value;

  if (!hasLangCookie) {
    const response = NextResponse.redirect(request.nextUrl);
    response.cookies.set("NEXT_LOCALE", "ar", { path: "/" });
    return response;
  }

  const intlMiddleware = createMiddleware({
    locales,
    defaultLocale: "ar",
    localePrefix,
  });

  const response = intlMiddleware(request);

  const sessionCookie = request.cookies.get(SESSION_COOKIE)?.value;

  if (!sessionCookie && isDashboardPath(pathname)) {
    const locale = resolveLocaleForRedirect(request, pathname);
    const home = new URL(`/${locale}`, request.url);
    home.searchParams.set("loginRequired", "1");
    return NextResponse.redirect(home);
  }

  if (!sessionCookie && isOtherUserOnlyPath(pathname)) {
    const redirectUrl = new URL("/auth/require-login", request.url);
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
