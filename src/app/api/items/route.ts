import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const items = await prisma.item.findMany({
    include: {
      subdomain: { include: { course: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const body = await req.json();
  const item = await prisma.item.create({
    data: {
      subdomainId: body.subdomainId,
      title: body.title,
      stem: body.stem,
      answerSpec:
        typeof body.answerSpec === "string"
          ? body.answerSpec
          : JSON.stringify(body.answerSpec),
      difficulty: body.difficulty ?? 0,
      active: body.active ?? true,
    },
  });
  return NextResponse.json(item, { status: 201 });
}
