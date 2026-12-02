import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { listAlgorithms } from "@/lib/algorithms";
import { prisma } from "@/lib/db";
import { nanoid } from "nanoid";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const tests = await prisma.test.findMany({
    include: {
      _count: { select: { items: true, assignments: true } },
      courses: { include: { course: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ tests, algorithms: listAlgorithms() });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const itemIds: string[] = body.itemIds ?? [];
  const courseIds: string[] = body.courseIds ?? [];

  const test = await prisma.test.create({
    data: {
      title: String(body.title ?? "Untitled test"),
      instruction: String(body.instruction ?? ""),
      algorithmId: String(body.algorithmId ?? "elo-rasch-1pl"),
      algorithmConfig: JSON.stringify(body.algorithmConfig ?? {}),
      maxAttempts: Number(body.maxAttempts ?? 3),
      maxItemsPerAttempt: Number(body.maxItemsPerAttempt ?? 10),
      timeLimitSec: (() => {
        if (body.timeLimitSec === "" || body.timeLimitSec == null) return null;
        const n = Number(body.timeLimitSec);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
      })(),
      showStudentMetrics: body.showStudentMetrics ?? "OFF",
      demoEnabled: Boolean(body.demoEnabled),
      demoToken: body.demoEnabled ? nanoid(12) : null,
      createdById: session!.userId,
      items: {
        create: itemIds.map((itemId, order) => ({ itemId, order })),
      },
      courses: {
        create: courseIds.map((courseId) => ({ courseId })),
      },
    },
    include: { items: true, courses: true },
  });
  return NextResponse.json(test, { status: 201 });
}
