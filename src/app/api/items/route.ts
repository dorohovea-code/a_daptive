import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";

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

  // Ensure domain is a leaf
  const children = await prisma.domain.count({
    where: { parentId: body.domainId },
  });
  if (children > 0) {
    return NextResponse.json(
      { error: "Items can only attach to leaf domains" },
      { status: 400 },
    );
  }

  const item = await prisma.item.create({
    data: {
      domainId: body.domainId,
      title: String(body.title),
      stem: String(body.stem),
      answerSpec:
        typeof body.answerSpec === "string"
          ? body.answerSpec
          : JSON.stringify(body.answerSpec),
      difficulty: Number(body.difficulty ?? 0),
      createdById: session!.userId,
    },
  });
  return NextResponse.json(item, { status: 201 });
}
