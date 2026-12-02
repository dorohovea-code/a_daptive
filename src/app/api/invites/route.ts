import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { teacherAccessibleGroupIds } from "@/lib/groups";
import { prisma } from "@/lib/db";
import { nanoid } from "nanoid";
import { sendInviteEmail } from "@/lib/email";
import { isValidEmail } from "@/lib/security";

export async function POST(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "TEACHER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const groupId = String(body.groupId ?? "");
  const emailTo = String(body.emailTo ?? "")
    .trim()
    .toLowerCase();

  if (session!.activeRole === "TEACHER") {
    const allowed = await teacherAccessibleGroupIds(session!.userId);
    if (!allowed.includes(groupId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  if (emailTo && !isValidEmail(emailTo)) {
    return NextResponse.json({ error: "Invalid emailTo" }, { status: 400 });
  }

  const group = await prisma.studentGroup.findUnique({ where: { id: groupId } });
  if (!group) {
    return NextResponse.json({ error: "Group not found" }, { status: 404 });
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

  let email: { sent: boolean; error?: string } | undefined;
  if (emailTo) {
    const result = await sendInviteEmail({
      to: emailTo,
      groupName: group.name,
      token: invite.token,
      invitedBy: session!.name,
    });
    email = result.ok
      ? { sent: true }
      : { sent: false, error: result.error };
  }

  return NextResponse.json(
    {
      ...invite,
      registerPath: `/register?invite=${invite.token}`,
      email,
    },
    { status: 201 },
  );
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
