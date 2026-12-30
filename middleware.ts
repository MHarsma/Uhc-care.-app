import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Server-side route protection, backed by the `uhc_auth_token` cookie that
 * lib/auth/session.ts mirrors alongside localStorage on login/logout.
 *
 * Note for local development: that cookie is set without `Secure` when the
 * page isn't served over HTTPS (see lib/auth/session.ts) — a `Secure`
 * cookie is silently refused by the browser over plain HTTP, which was why
 * this middleware never actually saw a token at all on http://localhost,
 * even right after a successful login.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("uhc_auth_token")?.value;
  const hasToken = Boolean(token && token.trim() !== "" && token !== "undefined");

  // Static assets and internal routes are allowed
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // If visiting the root '/', always redirect: to dashboard if logged in, or login if not logged in
  if (pathname === "/") {
    return NextResponse.redirect(new URL(hasToken ? "/dashboard" : "/login", request.url));
  }

  // Protected pages
  const protectedPaths = [
    "/dashboard",
    "/period",
    "/partner",
    "/workout",
    "/notes",
    "/pairing",
    "/routine-history",
    "/analytics",
    "/settings",
    "/fitness",
    "/tasks",
  ];

  const isProtected = protectedPaths.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (isProtected && !hasToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If client explicitly redirected due to missing/expired token, clear stale cookie and allow /login
  if (pathname === "/login" && request.nextUrl.searchParams.get("session") === "expired") {
    const response = NextResponse.next();
    response.cookies.delete("uhc_auth_token");
    return response;
  }

  // If already logged in and visiting login or signup, redirect to dashboard
  if ((pathname === "/login" || pathname === "/signup") && hasToken) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon-.*\\.png|manifest\\.json).*)"],
};
