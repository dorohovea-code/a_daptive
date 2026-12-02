import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getDefaultLocale,
  isLocale,
  LOCALE_COOKIE,
  LOCALES,
} from "@/lib/i18n/config";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const jar = await cookies();
  const cookie = jar.get(LOCALE_COOKIE)?.value ?? null;
  const session = await getSession();
  let preferredLocale: string | null = null;
  if (session) {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { preferredLocale: true },
    });
    preferredLocale = user?.preferredLocale ?? null;
  }
  return NextResponse.json({
    defaultLocale: getDefaultLocale(),
    cookieLocale: cookie,
    preferredLocale,
    locales: LOCALES,
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!isLocale(body.locale)) {
    return NextResponse.json({ error: "Unsupported locale" }, { status: 400 });
  }
  const locale = body.locale;

  const jar = await cookies();
  jar.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  const session = await getSession();
  if (session) {
    await prisma.user.update({
      where: { id: session.userId },
      data: { preferredLocale: locale },
    });
  }

  return NextResponse.json({ locale });
}
