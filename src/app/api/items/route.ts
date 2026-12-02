import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { answerSpecSchema } from "@/lib/answer";
import { tagsToJson } from "@/lib/items/tags";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = await prisma.item.findMany({
    include: { domain: true },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();

  const children = await prisma.domain.count({
    where: { parentId: body.domainId },
  });
  if (children > 0) {
    return NextResponse.json(
      { error: "Items can only attach to leaf domains" },
      { status: 400 },
    );
  }

  let answerSpec: unknown = body.answerSpec;
  if (typeof answerSpec === "string") {
    try {
      answerSpec = JSON.parse(answerSpec);
    } catch {
      return NextResponse.json({ error: "Invalid answerSpec JSON" }, { status: 400 });
    }
  }
  const parsedAnswer = answerSpecSchema.safeParse(answerSpec);
  if (!parsedAnswer.success) {
    return NextResponse.json(
      { error: "Invalid answerSpec", details: parsedAnswer.error.flatten() },
      { status: 400 },
    );
  }

  const tags = tagsToJson(body.tags);

  const keyRaw = body.key != null ? String(body.key).trim() : "";
  const timeLimit =
    body.timeLimitSec === "" || body.timeLimitSec == null
      ? null
      : Number(body.timeLimitSec);

  const item = await prisma.item.create({
    data: {
      domainId: body.domainId,
      key: keyRaw || null,
      title: String(body.title),
      stem: String(body.stem),
      answerSpec: JSON.stringify(parsedAnswer.data),
      explanation: String(body.explanation ?? ""),
      difficulty: Number(body.difficulty ?? 0),
      timeLimitSec:
        timeLimit != null && Number.isFinite(timeLimit) && timeLimit > 0
          ? Math.floor(timeLimit)
          : null,
      tags,
      createdById: session!.userId,
    },
  });
  return NextResponse.json(item, { status: 201 });
}
