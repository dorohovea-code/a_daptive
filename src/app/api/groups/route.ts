import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { teacherAccessibleGroupIds } from "@/lib/groups";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.activeRole === "TEACHER") {
    const ids = await teacherAccessibleGroupIds(session.userId);
    const groups = await prisma.studentGroup.findMany({
      where: { id: { in: ids } },
      include: {
        _count: { select: { students: true, children: true } },
        teachers: { include: { user: { select: { name: true, email: true } } } },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(groups);
  }

  const groups = await prisma.studentGroup.findMany({
    include: {
      _count: { select: { students: true, children: true } },
      teachers: { include: { user: { select: { name: true, email: true } } } },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(groups);
}

export async function POST(req: Request) {
  const session = await getSession();
  const body = await req.json();
  const name = String(body.name ?? "").trim();
  const parentId = body.parentId ? String(body.parentId) : null;

  if (!name) {
    return NextResponse.json({ error: "Name required" }, { status: 400 });
  }

  if (session?.activeRole === "ADMIN") {
    const group = await prisma.studentGroup.create({
      data: { name, parentId },
    });
    return NextResponse.json(group, { status: 201 });
  }

  if (session?.activeRole === "TEACHER" && parentId) {
    const allowed = await teacherAccessibleGroupIds(session.userId);
    if (!allowed.includes(parentId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const group = await prisma.studentGroup.create({
      data: { name, parentId },
    });
    return NextResponse.json(group, { status: 201 });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
