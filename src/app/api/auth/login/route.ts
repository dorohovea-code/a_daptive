import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  buildSessionForUser,
  createSessionToken,
  setSessionCookie,
  homeForRole,
} from "@/lib/auth";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isValidEmail } from "@/lib/security";

export async function POST(req: Request) {
  const limited = rateLimit({
    key: `login:${clientIp(req)}`,
    limit: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }

  const body = await req.json();
  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body.password ?? "");

  if (!email || !password || !isValidEmail(email)) {
    return NextResponse.json(
      { error: "Email and password are required" },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { roles: true },
  });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 },
    );
  }

  const session = await buildSessionForUser(user.id);
  if (!session) {
    return NextResponse.json({ error: "No roles assigned" }, { status: 403 });
  }
  const token = await createSessionToken(session);
  await setSessionCookie(token);

  if (isLocale(user.preferredLocale)) {
    const jar = await cookies();
    jar.set(LOCALE_COOKIE, user.preferredLocale, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return NextResponse.json({
    user: session,
    redirect: homeForRole(session.activeRole),
    locale: user.preferredLocale,
  });
}
