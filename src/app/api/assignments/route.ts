import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { teacherAccessibleGroupIds } from "@/lib/groups";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "TEACHER", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const assignments = await prisma.assignment.findMany({
    include: {
      group: true,
      test: true,
      course: true,
      assignedBy: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(assignments);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "TEACHER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const groupId = String(body.groupId ?? "");
  const testId = body.testId ? String(body.testId) : null;
  const courseId = body.courseId ? String(body.courseId) : null;
  if (!groupId || (!testId && !courseId) || (testId && courseId)) {
    return NextResponse.json(
      { error: "Provide groupId and exactly one of testId/courseId" },
      { status: 400 },
    );
  }

  if (session!.activeRole === "TEACHER") {
    const allowed = await teacherAccessibleGroupIds(session!.userId);
    if (!allowed.includes(groupId)) {
      return NextResponse.json({ error: "Forbidden group" }, { status: 403 });
    }
  }

  const assignment = await prisma.assignment.create({
    data: {
      groupId,
      testId,
      courseId,
      assignedById: session!.userId,
      opensAt: body.opensAt ? new Date(body.opensAt) : null,
      closesAt: body.closesAt ? new Date(body.closesAt) : null,
      maxAttemptsOverride:
        body.maxAttemptsOverride != null
          ? Number(body.maxAttemptsOverride)
          : null,
    },
  });
  return NextResponse.json(assignment, { status: 201 });
}
