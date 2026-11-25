import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { teacherAccessibleGroupIds } from "@/lib/groups";
import { prisma } from "@/lib/db";
import { nanoid } from "nanoid";

export async function POST(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "TEACHER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const groupId = String(body.groupId ?? "");
  if (session!.activeRole === "TEACHER") {
    const allowed = await teacherAccessibleGroupIds(session!.userId);
    if (!allowed.includes(groupId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  const invite = await prisma.groupInvite.create({
    data: {
      groupId,
      token: nanoid(16),
      maxUses: Number(body.maxUses ?? 50),
      enabled: true,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
    },
  });
  return NextResponse.json(invite, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "TEACHER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const id = String(body.id ?? "");
  const invite = await prisma.groupInvite.update({
    where: { id },
    data: {
      enabled: body.enabled ?? undefined,
      maxUses: body.maxUses != null ? Number(body.maxUses) : undefined,
    },
  });
  return NextResponse.json(invite);
}
