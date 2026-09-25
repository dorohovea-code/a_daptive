import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const groups = await prisma.studentGroup.findMany({
    include: {
      courses: { include: { course: true } },
      students: true,
      _count: { select: { students: true } },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(groups);
}

export async function POST(req: Request) {
  const body = await req.json();
  const group = await prisma.studentGroup.create({
    data: { name: body.name },
  });
  return NextResponse.json(group, { status: 201 });
}
