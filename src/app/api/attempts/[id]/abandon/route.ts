import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const attempt = await prisma.attempt.findUnique({ where: { id } });
  if (!attempt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!attempt.isDemo) {
    const session = await getSession();
    if (
      !session ||
      attempt.studentId !== session.studentId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json({ error: "Not in progress" }, { status: 400 });
  }
  await prisma.attempt.update({
    where: { id },
    data: { status: "ABANDONED", completedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
