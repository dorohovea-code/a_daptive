import { NextResponse } from "next/server";
import { submitResponse } from "@/lib/adaptive";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  let { studentId, itemId, answer } = body as {
    studentId?: string;
    itemId: string;
    answer: string;
  };

  if (session.role === "STUDENT") {
    studentId = session.studentId ?? undefined;
  }

  if (!studentId || !itemId || answer === undefined) {
    return NextResponse.json(
      { error: "studentId, itemId, and answer required" },
      { status: 400 },
    );
  }

  try {
    const result = await submitResponse({ studentId, itemId, answer });
    return NextResponse.json({
      correct: result.correct,
      thetaAfter: result.thetaAfter,
      difficultyAfter: result.difficultyAfter,
      pCorrect: result.pCorrect,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Submit failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
