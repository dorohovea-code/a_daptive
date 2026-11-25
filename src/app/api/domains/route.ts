import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const domains = await prisma.domain.findMany({
    include: { _count: { select: { items: true, children: true } } },
    orderBy: { title: "asc" },
  });
  return NextResponse.json(domains);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const domain = await prisma.domain.create({
    data: {
      title: String(body.title),
      slug: String(body.slug),
      parentId: body.parentId ?? null,
    },
  });
  return NextResponse.json(domain, { status: 201 });
}
