import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const courses = await prisma.course.findMany({
    include: {
      tests: { include: { test: true } },
      _count: { select: { assignments: true } },
    },
    orderBy: { title: "asc" },
  });
  return NextResponse.json(courses);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !["ADMIN", "METHODIST"].includes(session.activeRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const course = await prisma.course.create({
    data: {
      slug: String(body.slug),
      title: String(body.title),
      description: String(body.description ?? ""),
    },
  });
  return NextResponse.json(course, { status: 201 });
}
