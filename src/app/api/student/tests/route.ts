import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAccessibleTestsForStudent } from "@/lib/assignments";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session?.studentId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tests = await getAccessibleTestsForStudent(session.studentId);

  const withProgress = await Promise.all(
    tests.map(async (t) => {
      const attempts = await prisma.attempt.findMany({
        where: {
          studentId: session.studentId!,
          testId: t.testId,
          isDemo: false,
        },
        orderBy: { startedAt: "desc" },
      });
      const used = attempts.filter((a) => a.status !== "ABANDONED").length;
      // abandoned also counts per Q37
      const usedAll = attempts.length;
      const inProgress = attempts.find((a) => a.status === "IN_PROGRESS");
      return {
        ...t,
        attemptsUsed: usedAll,
        attemptsRemaining: Math.max(0, t.maxAttempts - usedAll),
        inProgressAttemptId: inProgress?.id ?? null,
        lastStatus: attempts[0]?.status ?? null,
      };
    }),
  );

  return NextResponse.json({ tests: withProgress });
}
