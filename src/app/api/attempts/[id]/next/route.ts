import { NextResponse } from "next/server";
import { pickNextForAttempt } from "@/lib/adaptive";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

async function canAccessAttempt(attemptId: string) {
  const attempt = await prisma.attempt.findUnique({ where: { id: attemptId } });
  if (!attempt) return { ok: false as const, status: 404 };
  if (attempt.isDemo) return { ok: true as const, attempt };
  const session = await getSession();
  if (!session) return { ok: false as const, status: 401 };
  if (
    session.activeRole === "STUDENT" &&
    attempt.studentId === session.studentId
  ) {
    return { ok: true as const, attempt };
  }
  if (["ADMIN", "METHODIST", "TEACHER"].includes(session.activeRole)) {
    return { ok: true as const, attempt };
  }
  return { ok: false as const, status: 403 };
}

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const access = await canAccessAttempt(id);
  if (!access.ok) {
    return NextResponse.json({ error: "Forbidden" }, { status: access.status });
  }
  const next = await pickNextForAttempt(id);
  const attempt = await prisma.attempt.findUniqueOrThrow({
    where: { id },
    include: { test: true },
  });
  return NextResponse.json({
    attempt: {
      id: attempt.id,
      status: attempt.status,
      isDemo: attempt.isDemo,
      testTitle: attempt.test.title,
      instruction: attempt.test.instruction,
      showStudentMetrics: attempt.test.showStudentMetrics,
      algorithmId: attempt.test.algorithmId,
      timeLimitSec: attempt.test.timeLimitSec,
      startedAt: attempt.startedAt.toISOString(),
    },
    next,
  });
}
