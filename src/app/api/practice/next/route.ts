import { NextResponse } from "next/server";
import { pickNextItem } from "@/lib/adaptive";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  let { studentId, subdomainId, excludeItemIds } = body as {
    studentId?: string;
    subdomainId: string;
    excludeItemIds?: string[];
  };

  if (session.role === "STUDENT") {
    if (!session.studentId) {
      return NextResponse.json(
        { error: "No student profile" },
        { status: 400 },
      );
    }
    studentId = session.studentId;
  }

  if (!studentId || !subdomainId) {
    return NextResponse.json(
      { error: "studentId and subdomainId required" },
      { status: 400 },
    );
  }

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      group: { include: { courses: true } },
    },
  });
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  const subdomain = await prisma.subdomain.findUnique({
    where: { id: subdomainId },
  });
  if (!subdomain) {
    return NextResponse.json({ error: "Subdomain not found" }, { status: 404 });
  }

  if (student.groupId) {
    const allowed = student.group?.courses.some(
      (gc) => gc.courseId === subdomain.courseId,
    );
    if (!allowed) {
      return NextResponse.json(
        { error: "Course not assigned to student's group" },
        { status: 403 },
      );
    }
  }

  const next = await pickNextItem(studentId, subdomainId, excludeItemIds ?? []);
  if (!next) {
    return NextResponse.json({ item: null });
  }

  const { answerSpec: rawSpec, ...safe } = next.item;
  const spec = JSON.parse(rawSpec) as {
    type: string;
    options?: string[];
  };
  const promptSpec =
    spec.type === "mcq"
      ? { type: "mcq" as const, options: spec.options ?? [] }
      : { type: spec.type as "numeric" | "short" };

  return NextResponse.json({
    item: safe,
    promptSpec,
    theta: next.theta,
    pCorrect: next.pCorrect,
  });
}
