import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import {
  buildSessionForUser,
  createSessionToken,
  setSessionCookie,
  homeForRole,
} from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json();
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body.password ?? "");
  const inviteToken = String(body.inviteToken ?? "").trim();

  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Name must be at least 2 characters" },
      { status: 400 },
    );
  }
  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Enter a valid email" },
      { status: 400 },
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 },
    );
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

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.$transaction(async (tx) => {
    const student = await tx.student.create({
      data: { name, email, groupId: invite.groupId },
    });
    const u = await tx.user.create({
      data: {
        email,
        name,
        passwordHash,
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

  return NextResponse.json(
    { user: session, redirect: homeForRole("STUDENT") },
    { status: 201 },
  );
}
