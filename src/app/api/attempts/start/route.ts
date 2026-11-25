import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAccessibleTestsForStudent } from "@/lib/assignments";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getSession();
  const body = await req.json();
  const testId = String(body.testId ?? "");
  const isDemo = Boolean(body.isDemo);
  const demoToken = body.demoToken ? String(body.demoToken) : null;

  if (isDemo || demoToken) {
    const test = demoToken
      ? await prisma.test.findFirst({
          where: { demoToken, demoEnabled: true },
        })
      : await prisma.test.findUnique({ where: { id: testId } });
    if (!test || (demoToken && !test.demoEnabled)) {
      return NextResponse.json({ error: "Demo not available" }, { status: 404 });
    }
    // staff demo without token requires login
    if (!demoToken) {
      if (
        !session ||
        !["ADMIN", "METHODIST", "TEACHER"].includes(session.activeRole)
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    const attempt = await prisma.attempt.create({
      data: {
        testId: test.id,
        isDemo: true,
        studentId: null,
        assignmentId: null,
      },
    });
    return NextResponse.json({ attemptId: attempt.id, isDemo: true });
  }

  if (!session?.studentId || session.activeRole !== "STUDENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accessible = await getAccessibleTestsForStudent(session.studentId);
  const entry = accessible.find((t) => t.testId === testId);
  if (!entry) {
    return NextResponse.json({ error: "Test not assigned" }, { status: 403 });
  }

  const existing = await prisma.attempt.findFirst({
    where: {
      studentId: session.studentId,
      testId,
      isDemo: false,
      status: "IN_PROGRESS",
    },
  });
  if (existing) {
    return NextResponse.json({ attemptId: existing.id, resumed: true });
  }

  const used = await prisma.attempt.count({
    where: { studentId: session.studentId, testId, isDemo: false },
  });
  if (used >= entry.maxAttempts) {
    return NextResponse.json({ error: "No attempts left" }, { status: 400 });
  }

  const attempt = await prisma.attempt.create({
    data: {
      testId,
      studentId: session.studentId,
      assignmentId: entry.assignmentIds[0] ?? null,
      isDemo: false,
    },
  });

  return NextResponse.json({ attemptId: attempt.id, resumed: false });
}
