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
import { sendWelcomeEmail } from "@/lib/email";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isValidEmail, passwordPolicyError } from "@/lib/security";

export async function POST(req: Request) {
  const limited = rateLimit({
    key: `register:${clientIp(req)}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many registration attempts. Try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }

  const body = await req.json();
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body.password ?? "");
  const inviteToken = String(body.inviteToken ?? "").trim();
  const jar = await cookies();
  const cookieLocale = jar.get(LOCALE_COOKIE)?.value;
  const preferredLocale = isLocale(cookieLocale) ? cookieLocale : null;

  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Name must be at least 2 characters" },
      { status: 400 },
    );
  }
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Enter a valid email" },
      { status: 400 },
    );
  }
  const passwordError = passwordPolicyError(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }
  if (!inviteToken) {
    return NextResponse.json(
      { error: "Group invite token is required" },
      { status: 400 },
    );
  }

  const invite = await prisma.groupInvite.findUnique({
    where: { token: inviteToken },
  });
  if (
    !invite ||
    !invite.enabled ||
    (invite.expiresAt && invite.expiresAt < new Date()) ||
    invite.usedCount >= invite.maxUses
  ) {
    return NextResponse.json(
      { error: "Invite link is invalid or exhausted" },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "A user with this email already exists" },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.$transaction(async (tx) => {
    const student = await tx.student.create({
      data: { name, email, groupId: invite.groupId },
    });
    const u = await tx.user.create({
      data: {
        email,
        name,
        passwordHash,
        preferredLocale,
        studentId: student.id,
        roles: { create: [{ role: "STUDENT" }] },
      },
    });
    await tx.groupInvite.update({
      where: { id: invite.id },
      data: { usedCount: { increment: 1 } },
    });
    return u;
  });

  const session = await buildSessionForUser(user.id, "STUDENT");
  if (!session) {
    return NextResponse.json({ error: "Session failed" }, { status: 500 });
  }
  await setSessionCookie(await createSessionToken(session));

  // Best-effort system email — registration must not fail if mail is down
  void sendWelcomeEmail({ to: email, name, userId: user.id }).catch((err) =>
    console.error("[email] welcome failed", err),
  );

  return NextResponse.json(
    { user: session, redirect: homeForRole("STUDENT") },
    { status: 201 },
  );
}
