import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import {
  buildSessionForUser,
  createSessionToken,
  getSession,
  setSessionCookie,
  homeForRole,
} from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const role = body.role as Role;
  if (!session.roles.includes(role)) {
    return NextResponse.json({ error: "Role not granted" }, { status: 403 });
  }
  const next = await buildSessionForUser(session.userId, role);
  if (!next) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
  await setSessionCookie(await createSessionToken(next));
  return NextResponse.json({ user: next, redirect: homeForRole(role) });
}
