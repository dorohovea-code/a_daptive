import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken, homeForRole } from "@/lib/auth";
import type { Role } from "@prisma/client";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const roleHome = (role: Role) => homeForRole(role);

  if ((pathname === "/login" || pathname === "/register") && session) {
    const url = request.nextUrl.clone();
    url.pathname = roleHome(session.activeRole);
    return NextResponse.redirect(url);
  }

  const protectedPrefixes = [
    "/dashboard",
    "/teacher",
    "/methodist",
    "/admin",
    "/attempt",
    "/api/student",
    "/api/attempts",
    "/api/tests",
    "/api/assignments",
    "/api/domains",
    "/api/items",
    "/api/courses",
    "/api/groups",
    "/api/invites",
    "/api/students",
    "/api/export",
    "/api/auth/switch-role",
  ];

  const needsAuth = protectedPrefixes.some((p) => pathname.startsWith(p));
  // public demo start via token is under /api/attempts/start with body — still needs care
  if (pathname.startsWith("/demo")) {
    return NextResponse.next();
  }

  if (needsAuth && !session) {
    if (pathname.startsWith("/api/")) {
      // allow demo start without session when handled in route
      if (pathname === "/api/attempts/start") {
        return NextResponse.next();
      }
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (session) {
    if (pathname.startsWith("/admin") && session.activeRole !== "ADMIN") {
      return NextResponse.redirect(
        new URL(roleHome(session.activeRole), request.url),
      );
    }
    if (
      pathname.startsWith("/methodist") &&
      !["METHODIST", "ADMIN"].includes(session.activeRole)
    ) {
      return NextResponse.redirect(
        new URL(roleHome(session.activeRole), request.url),
      );
    }
    if (
      pathname.startsWith("/teacher") &&
      !["TEACHER", "ADMIN"].includes(session.activeRole)
    ) {
      return NextResponse.redirect(
        new URL(roleHome(session.activeRole), request.url),
      );
    }
    if (
      pathname.startsWith("/dashboard") &&
      session.activeRole !== "STUDENT"
    ) {
      return NextResponse.redirect(
        new URL(roleHome(session.activeRole), request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/dashboard/:path*",
    "/teacher/:path*",
    "/methodist/:path*",
    "/admin/:path*",
    "/attempt/:path*",
    "/demo/:path*",
    "/api/student/:path*",
    "/api/attempts/:path*",
    "/api/tests/:path*",
    "/api/assignments/:path*",
    "/api/domains/:path*",
    "/api/items/:path*",
    "/api/courses/:path*",
    "/api/groups/:path*",
    "/api/invites/:path*",
    "/api/students/:path*",
    "/api/export/:path*",
    "/api/auth/switch-role",
  ],
};
