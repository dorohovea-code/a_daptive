import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await params;
  const src = await prisma.test.findUniqueOrThrow({
    where: { id },
    include: { items: true, courses: true },
  });

  const copy = await prisma.test.create({
    data: {
      title: `${src.title} (copy)`,
      instruction: src.instruction,
      algorithmId: src.algorithmId,
      algorithmConfig: src.algorithmConfig,
      maxAttempts: src.maxAttempts,
      maxItemsPerAttempt: src.maxItemsPerAttempt,
      timeLimitSec: src.timeLimitSec,
      showStudentMetrics: src.showStudentMetrics,
      demoEnabled: false,
      demoToken: null,
      createdById: session!.userId,
      items: {
        create: src.items.map((ti) => ({
          itemId: ti.itemId,
          order: ti.order,
        })),
      },
      courses: {
        create: src.courses.map((c) => ({ courseId: c.courseId })),
      },
    },
  });
  return NextResponse.json(copy, { status: 201 });
}
