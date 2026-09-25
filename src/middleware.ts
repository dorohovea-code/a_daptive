import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const needsAuth =
    pathname.startsWith("/practice") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/practice") ||
    pathname.startsWith("/api/courses") ||
    pathname.startsWith("/api/items") ||
    pathname.startsWith("/api/groups") ||
    pathname.startsWith("/api/students");

  if (needsAuth && !session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/admin") && session?.role !== "ADMIN") {
    const url = request.nextUrl.clone();
    url.pathname = "/practice";
    return NextResponse.redirect(url);
  }

  if (
    (pathname.startsWith("/api/courses") ||
      pathname.startsWith("/api/items") ||
      pathname.startsWith("/api/groups")) &&
    request.method !== "GET" &&
    session?.role !== "ADMIN"
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (pathname.startsWith("/api/groups/") && request.method !== "GET") {
    if (session?.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  if (
    (pathname === "/login" || pathname === "/register") &&
    session
  ) {
    const url = request.nextUrl.clone();
    url.pathname = session.role === "ADMIN" ? "/admin" : "/practice";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/practice/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/api/practice/:path*",
    "/api/courses/:path*",
    "/api/items/:path*",
    "/api/groups/:path*",
    "/api/students/:path*",
  ],
};
