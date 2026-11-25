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
  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body.password ?? "");

  if (!email || !password) {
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

  return NextResponse.json({
    user: session,
    redirect: homeForRole(session.activeRole),
  });
}
