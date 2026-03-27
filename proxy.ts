import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public paths that don't need auth
  const publicPaths = [
    "/login",
    "/api/auth/login",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
  ];
  const isPublicPath = publicPaths.some((p) => pathname.startsWith(p));
  const isApiPath = pathname.startsWith("/api/");
  const isStaticPath =
    pathname.startsWith("/_next/") || pathname.startsWith("/favicon.ico");

  if (isStaticPath || isPublicPath) {
    return NextResponse.next();
  }

  const token = request.cookies.get("session-token")?.value;

  if (!token) {
    if (isApiPath) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
