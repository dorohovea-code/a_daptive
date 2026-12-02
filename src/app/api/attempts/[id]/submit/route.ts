import { NextResponse } from "next/server";
import { submitAttemptAnswer } from "@/lib/adaptive";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const attempt = await prisma.attempt.findUnique({ where: { id } });
  if (!attempt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!attempt.isDemo) {
    const session = await getSession();
    if (
      !session ||
      session.activeRole !== "STUDENT" ||
      attempt.studentId !== session.studentId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const body = await req.json();
  try {
    const result = await submitAttemptAnswer({
      attemptId: id,
      itemId: String(body.itemId),
      answer: String(body.answer ?? ""),
      timedOut: Boolean(body.timedOut),
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 },
    );
  }
}
